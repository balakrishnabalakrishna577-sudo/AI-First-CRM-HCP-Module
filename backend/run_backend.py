import sys
import os

backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, backend_dir)

os.chdir(backend_dir)

import uvicorn

if __name__ == "__main__":
    print("Starting AI-First CRM Backend...")
    print(f"Backend Directory: {backend_dir}")
    print("=" * 50)

    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,
        log_level="info"
    )
