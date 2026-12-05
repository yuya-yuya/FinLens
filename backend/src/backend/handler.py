import os

from backend.bedrock import generate_response


MODEL_ID = os.getenv(
    "BEDROCK_MODEL_ID",
    "apac.amazon.nova-lite-v1:0",
)


def lambda_handler(event, context):
    """LambdaからBedrockを呼び出す。"""

    prompt = event.get("prompt")

    if not isinstance(prompt, str) or not prompt.strip():
        return {
            "statusCode": 400,
            "error": "prompt is required",
        }

    answer = generate_response(
        prompt=prompt,
        model_id=MODEL_ID,
    )

    return {
        "statusCode": 200,
        "answer": answer,
    }
