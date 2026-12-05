import boto3


def generate_response(
    prompt: str,
    model_id: str,
    client=None,
) -> str:
    """Amazon Bedrockを利用してAIの回答を生成する。"""

    if client is None:
        client = boto3.client("bedrock-runtime")

    response = client.converse(
        modelId=model_id,
        messages=[
            {
                "role": "user",
                "content": [
                    {"text": prompt}
                ],
            }
        ],
        inferenceConfig={
            "maxTokens": 300,
            "temperature": 0.2,
        },
    )

    return response["output"]["message"]["content"][0]["text"]
