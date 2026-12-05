from unittest.mock import Mock

from backend.bedrock import generate_response


def test_generate_response():
    mock_client = Mock()

    mock_client.converse.return_value = {
        "output": {
            "message": {
                "content": [
                    {"text": "テスト回答です。"}
                ]
            }
        }
    }

    result = generate_response(
        prompt="有価証券報告書とは？",
        model_id="amazon.nova-lite-v1:0",
        client=mock_client,
    )

    assert result == "テスト回答です。"

    mock_client.converse.assert_called_once_with(
        modelId="amazon.nova-lite-v1:0",
        messages=[
            {
                "role": "user",
                "content": [
                    {"text": "有価証券報告書とは？"}
                ],
            }
        ],
        inferenceConfig={
            "maxTokens": 300,
            "temperature": 0.2,
        },
    )
