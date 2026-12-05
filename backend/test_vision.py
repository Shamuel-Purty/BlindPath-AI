
import base64
import requests

# Use a local test image
image_path = input("Enter image path: ").strip()

question = input("Ask something about the image: ").strip()

with open(image_path, "rb") as image_file:
    encoded_image = base64.b64encode(
        image_file.read()
    ).decode("utf-8")

payload = {
    "question": question,
    "image": f"data:image/jpeg;base64,{encoded_image}"
}

try:
    response = requests.post(
        "http://127.0.0.1:5000/api/ask-vision",
        json=payload,
        timeout=120
    )

    print("\nHTTP Status:", response.status_code)
    print("Gemini Response:")
    print(response.json())

except requests.RequestException as error:
    print("Connection error:", error)
