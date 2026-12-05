
import os
import base64
import re

from flask import Flask, request, jsonify, send_from_directory
from dotenv import load_dotenv
from google import genai
from google.genai import types
from flask_cors import CORS

# Load environment variables
load_dotenv()

app = Flask(__name__)
# Serve BlindPath AI frontend

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

@app.route("/")
def serve_frontend():
    return send_from_directory(PROJECT_ROOT, "index.html")

@app.route("/css/<path:filename>")
def serve_css(filename):
    return send_from_directory(
        os.path.join(PROJECT_ROOT, "css"),
        filename
    )

@app.route("/js/<path:filename>")
def serve_javascript(filename):
    return send_from_directory(
        os.path.join(PROJECT_ROOT, "js"),
        filename
    )

CORS(app, resources={r"/api/*": {"origins": "*"}})

app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024

API_KEY = os.getenv("GEMINI_API_KEY")

# Keep the model configurable
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

# Supported image formats
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp"
}


@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "success",
        "message": "BlindPath AI backend is running."
    })


@app.route("/api/ask-vision", methods=["POST"])
def ask_vision():

    if not API_KEY:
        return jsonify({
            "error": "Gemini API key is not configured."
        }), 500

    data = request.get_json(silent=True) or {}

    question = data.get("question", "").strip()
    image_data = data.get("image", "")

    if not question:
        return jsonify({"error": "Please enter a question."}), 400

    if len(question) > 1000:
        return jsonify({"error": "Question is too long."}), 400

    if not image_data:
        return jsonify({"error": "No image was provided."}), 400

    match = re.fullmatch(
        r"data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]*={0,2})",
        image_data
    )

    if not match:
        return jsonify({"error": "Invalid image format."}), 400

    mime_type = match.group(1)
    encoded_image = match.group(2)

    if mime_type not in ALLOWED_MIME_TYPES:
        return jsonify({"error": "Unsupported image format."}), 400

    try:
        image_bytes = base64.b64decode(
            encoded_image,
            validate=True
        )

        if not image_bytes or len(image_bytes) > 6 * 1024 * 1024:
            return jsonify({"error": "Image size is invalid."}), 400

        client = genai.Client(api_key=API_KEY)

        prompt = f"""
You are BlindPath AI, an assistive visual information assistant.

Answer the user's question using only what can reasonably
be observed in the supplied image.

Be concise, clear and descriptive.
Mention uncertainty when something is unclear.
Never invent objects or details.
Never claim that an area is safe to walk through.
Do not provide navigation or collision-avoidance guarantees.

User question: {question}
"""

        image_part = types.Part.from_bytes(
            data=image_bytes,
            mime_type=mime_type
        )

        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[prompt, image_part]
        )

        answer = response.text

        if not answer:
            return jsonify({
                "error": "The AI could not generate an answer."
            }), 502

        return jsonify({
            "status": "success",
            "answer": answer
        })

    except Exception:
        app.logger.exception("Gemini vision request failed")

        return jsonify({
            "error": "Unable to analyze the image. Please try again."
        }), 502


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "error": "The uploaded image is too large."
    }), 413


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
)