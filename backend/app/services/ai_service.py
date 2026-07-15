import json
import uuid
import re
from typing import Dict, Any, List, TypedDict, Annotated
from datetime import date
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from app.core.config import settings


class ConversationState(TypedDict):
    messages: Annotated[List, add_messages]
    extracted_data: Dict[str, Any]
    missing_fields: List[str]
    is_complete: bool
    session_id: str


REQUIRED_FIELDS = ["doctor_name", "specialty", "hospital", "date", "products", "outcome"]

FIELD_LABELS = {
    "doctor_name": "doctor's name",
    "specialty": "doctor's specialty",
    "hospital": "hospital or clinic name",
    "date": "date of the meeting",
    "products": "products discussed",
    "outcome": "meeting outcome",
}


class AIService:

    def __init__(self):
        self.llm = ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model_name=settings.GROQ_MODEL,
            temperature=0.4,
            max_tokens=1024,
        )
        self.fallback_llm = ChatGroq(
            api_key=settings.GROQ_API_KEY,
            model_name=settings.FALLBACK_GROQ_MODEL,
            temperature=0.4,
            max_tokens=1024,
        )
        self.graph = self._build_graph()

    def _invoke_llm(self, messages):
        try:
            return self.llm.invoke(messages)
        except Exception as e:
            print(f"Primary model failed ({settings.GROQ_MODEL}): {e}. Trying fallback...")
            return self.fallback_llm.invoke(messages)

    def _build_graph(self) -> StateGraph:
        workflow = StateGraph(ConversationState)
        workflow.add_node("extract_information", self._extract_information_node)
        workflow.add_node("check_completeness", self._check_completeness_node)
        workflow.add_node("respond_conversationally", self._respond_conversationally_node)
        workflow.add_node("generate_summary", self._generate_summary_node)
        workflow.set_entry_point("extract_information")
        workflow.add_edge("extract_information", "check_completeness")
        workflow.add_conditional_edges(
            "check_completeness",
            self._route_after_check,
            {"ask_more": "respond_conversationally", "complete": "generate_summary"},
        )
        workflow.add_edge("respond_conversationally", END)
        workflow.add_edge("generate_summary", END)
        return workflow.compile()

    def _extract_information_node(self, state: ConversationState) -> ConversationState:
        conversation_text = ""
        for msg in state["messages"]:
            if isinstance(msg, HumanMessage):
                conversation_text += f"User: {msg.content}\n"
            elif isinstance(msg, AIMessage):
                conversation_text += f"Assistant: {msg.content}\n"

        today_str = date.today().isoformat()
        extraction_prompt = (
            "You are a CRM data extraction assistant for pharmaceutical sales reps.\n\n"
            "Analyse the ENTIRE conversation below and extract any CRM fields that have been provided.\n"
            "Return ONLY a valid JSON object. Set a field to null if not mentioned.\n\n"
            "Fields to extract:\n"
            "- doctor_name: Full name of the healthcare professional\n"
            "- specialty: Medical specialty (e.g. Cardiologist)\n"
            "- hospital: Hospital or clinic name\n"
            f"- date: Meeting date as YYYY-MM-DD (use {today_str} if 'today' is mentioned)\n"
            "- products: List of product names discussed (array)\n"
            "- samples: Number of samples given (integer or null)\n"
            "- outcome: Meeting outcome / summary sentence\n"
            "- follow_up_date: Follow-up date as YYYY-MM-DD or null\n"
            "- meeting_duration: Duration in minutes (integer or null)\n"
            "- notes: Any extra notes\n\n"
            f"Already extracted so far: {json.dumps(state.get('extracted_data', {}))}\n\n"
            f"Full conversation:\n{conversation_text}\n"
            "Return ONLY a JSON object — no explanation, no markdown fences.\n"
            'Example: {"doctor_name":"Dr. Sharma","specialty":"Cardiologist","hospital":"Apollo",'
            f'"date":"{today_str}","products":["CardioX"],"samples":null,"outcome":"Positive",'
            '"follow_up_date":null,"meeting_duration":null,"notes":null}'
        )

        try:
            response = self._invoke_llm([SystemMessage(content=extraction_prompt)])
            extracted_json = self._parse_json_response(response.content)
            current_data = state.get("extracted_data", {})
            for key, value in extracted_json.items():
                if value is not None and value != "" and value != []:
                    current_data[key] = value
            state["extracted_data"] = current_data
        except Exception as e:
            print(f"Error in extraction: {e}")
        return state

    def _check_completeness_node(self, state: ConversationState) -> ConversationState:
        extracted_data = state.get("extracted_data", {})
        missing = [f for f in REQUIRED_FIELDS if not extracted_data.get(f)]
        state["missing_fields"] = missing
        state["is_complete"] = len(missing) == 0
        return state

    def _route_after_check(self, state: ConversationState) -> str:
        return "complete" if state["is_complete"] else "ask_more"

    def _respond_conversationally_node(self, state: ConversationState) -> ConversationState:
        missing_fields = state.get("missing_fields", [])
        extracted_data = state.get("extracted_data", {})

        known_parts = []
        for field in REQUIRED_FIELDS:
            val = extracted_data.get(field)
            if val:
                if isinstance(val, list):
                    val = ", ".join(val)
                known_parts.append(f"{FIELD_LABELS.get(field, field)}: {val}")
        known_summary = "; ".join(known_parts) if known_parts else "nothing yet"

        next_missing = missing_fields[:2]
        missing_labels = [FIELD_LABELS.get(f, f) for f in next_missing]

        user_messages = [m for m in state["messages"] if isinstance(m, HumanMessage)]
        last_user_msg = user_messages[-1].content if user_messages else ""

        response_prompt = (
            "You are a friendly CRM assistant helping a pharma sales rep log a doctor visit.\n\n"
            f"What we know so far: {known_summary}\n\n"
            f"Still needed: {', '.join(missing_labels)}\n\n"
            f"The rep's last message was: \"{last_user_msg}\"\n\n"
            "Write a SHORT, natural response (1-3 sentences) that:\n"
            "1. Briefly acknowledges any new info from their last message (if relevant)\n"
            f"2. Asks for the next missing detail: {missing_labels[0]}\n"
            "3. Optionally hints at the other missing item if there is one\n\n"
            "Be warm and conversational — not robotic. Don't list field names literally.\n"
            "If their message was just a greeting like 'hi', respond warmly and ask what doctor visit they'd like to log."
        )

        try:
            response = self._invoke_llm([SystemMessage(content=response_prompt)])
            reply = response.content.strip()
        except Exception as e:
            print(f"Error generating conversational response: {e}")
            label = missing_labels[0] if missing_labels else "more details"
            reply = f"Could you tell me the {label}?"

        state["messages"].append(AIMessage(content=reply))
        return state

    def _generate_summary_node(self, state: ConversationState) -> ConversationState:
        extracted_data = state.get("extracted_data", {})
        products = extracted_data.get("products", [])
        products_str = ", ".join(products) if isinstance(products, list) else str(products or "N/A")

        lines = [
            "Great, I've got everything I need! Here's a summary of the visit:",
            "",
            f"**Doctor:** {extracted_data.get('doctor_name', 'N/A')}",
            f"**Specialty:** {extracted_data.get('specialty', 'N/A')}",
            f"**Hospital:** {extracted_data.get('hospital', 'N/A')}",
            f"**Date:** {extracted_data.get('date', 'N/A')}",
            f"**Products Discussed:** {products_str}",
            f"**Samples Provided:** {extracted_data.get('samples', 'None')}",
            f"**Meeting Duration:** {extracted_data.get('meeting_duration', 'N/A')} min",
            f"**Outcome:** {extracted_data.get('outcome', 'N/A')}",
            f"**Follow-up Date:** {extracted_data.get('follow_up_date', 'Not scheduled')}",
            "",
            "Click **Save Interaction** to log this visit, or let me know if anything needs correcting.",
        ]
        summary = "\n".join(lines)
        state["messages"].append(AIMessage(content=summary))
        state["is_complete"] = True
        return state

    def _parse_json_response(self, response: str) -> Dict[str, Any]:
        response = response.strip()
        for fence in ["```json", "```"]:
            if response.startswith(fence):
                response = response[len(fence):]
        if response.endswith("```"):
            response = response[:-3]
        response = response.strip()
        try:
            return json.loads(response)
        except json.JSONDecodeError:
            match = re.search(r"\{.*\}", response, re.DOTALL)
            if match:
                try:
                    return json.loads(match.group())
                except Exception:
                    pass
        return {}

    def start_conversation(self, initial_message: str, user_id: int) -> Dict[str, Any]:
        session_id = str(uuid.uuid4())
        initial_state = ConversationState(
            messages=[HumanMessage(content=initial_message)],
            extracted_data={},
            missing_fields=[],
            is_complete=False,
            session_id=session_id,
        )
        result = self.graph.invoke(initial_state)
        ai_messages = [msg for msg in result["messages"] if isinstance(msg, AIMessage)]
        last_message = ai_messages[-1].content if ai_messages else "Hi! Tell me about your doctor visit and I'll help you log it."
        return {
            "session_id": session_id,
            "message": last_message,
            "is_complete": result["is_complete"],
            "extracted_data": result["extracted_data"],
            "missing_fields": result["missing_fields"],
        }

    def continue_conversation(self, session_id: str, message: str, current_state: Dict[str, Any]) -> Dict[str, Any]:
        messages = []
        for msg_data in current_state.get("messages", []):
            if msg_data["role"] == "user":
                messages.append(HumanMessage(content=msg_data["content"]))
            else:
                messages.append(AIMessage(content=msg_data["content"]))
        messages.append(HumanMessage(content=message))

        state = ConversationState(
            messages=messages,
            extracted_data=current_state.get("extracted_data", {}),
            missing_fields=current_state.get("missing_fields", []),
            is_complete=False,
            session_id=session_id,
        )
        result = self.graph.invoke(state)
        ai_messages = [msg for msg in result["messages"] if isinstance(msg, AIMessage)]
        last_message = ai_messages[-1].content if ai_messages else "Thank you for the information."
        return {
            "session_id": session_id,
            "message": last_message,
            "is_complete": result["is_complete"],
            "extracted_data": result["extracted_data"],
            "missing_fields": result["missing_fields"],
        }

    def generate_interaction_summary(self, interaction_text: str) -> Dict[str, Any]:
        summary_prompt = (
            "Analyse this medical rep interaction and return a JSON object with:\n"
            "- summary: 2-3 sentence summary\n"
            "- sentiment: Positive, Neutral, or Negative\n"
            "- quality_score: integer 0-100\n"
            "- next_action: recommended next step\n\n"
            f"Interaction: {interaction_text}\n\n"
            "Return ONLY valid JSON. No markdown, no explanation.\n"
            'Example: {"summary":"...","sentiment":"Positive","quality_score":80,"next_action":"Schedule follow-up"}'
        )
        try:
            response = self._invoke_llm([SystemMessage(content=summary_prompt)])
            analysis = self._parse_json_response(response.content)
            return {
                "summary": analysis.get("summary", "Summary not available"),
                "sentiment": analysis.get("sentiment", "Neutral"),
                "quality_score": analysis.get("quality_score", 70),
                "next_action": analysis.get("next_action", "Schedule follow-up meeting"),
            }
        except Exception as e:
            print(f"Error generating summary: {e}")
            return {
                "summary": "Unable to generate summary",
                "sentiment": "Neutral",
                "quality_score": 50,
                "next_action": "Review interaction details",
            }


ai_service = AIService()
