
import os
import time
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types


# Load the .env file from the database folder
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(ENV_PATH)

# Read the API key securely
API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise ValueError(
        "GEMINI_API_KEY not found. Check your database/.env file."
    )

# Create the Gemini client
client = genai.Client(api_key=API_KEY)

# Select the Gemini model
MODEL_NAME = "gemini-3.8-flash"


def ask_gemini(message: str) -> str:
    last_error = None

    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=message,
                config=types.GenerateContentConfig(
                    system_instruction=(
                        "You are Mircha-Bete's AI rental assistant. "
                        "Help users with rental-related questions. "
                        "Be friendly, clear, and concise. "
                        "Support both English and Amharic. "
                        "Never invent property listings, prices, or facts. "
                        "If you do not have verified information, say so."
                    ),
                    thinking_config=types.ThinkingConfig(thinking_level="low"),
                    max_output_tokens=2000,
                ),
            )

            return response.text or "Sorry, I couldn't generate a response."

        except Exception as error:
            last_error = error
            print(f"Gemini attempt {attempt + 1} failed: {error}")

            if attempt < 2:
                time.sleep(2 * (attempt + 1))

    raise last_error
