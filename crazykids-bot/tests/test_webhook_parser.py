"""Tests del parser de payloads entrantes de Meta."""
from app.schemas import IncomingType
from app.webhook_parser import parse_webhook


def _envelope(messages: list[dict]) -> dict:
    return {
        "entry": [{
            "changes": [{
                "value": {"messaging_product": "whatsapp", "messages": messages}
            }]
        }]
    }


def test_parse_text_message():
    payload = _envelope([{
        "from": "573001111111",
        "id": "wamid.abc",
        "type": "text",
        "text": {"body": "hola"},
    }])
    result = parse_webhook(payload)

    assert len(result) == 1
    msg = result[0]
    assert msg.message_id == "wamid.abc"
    assert msg.from_phone == "573001111111"
    assert msg.type == IncomingType.TEXT
    assert msg.text == "hola"


def test_parse_interactive_list_reply():
    payload = _envelope([{
        "from": "573001111111",
        "id": "wamid.xyz",
        "type": "interactive",
        "interactive": {
            "type": "list_reply",
            "list_reply": {"id": "tienda_online", "title": "💻 Tienda online"},
        },
    }])
    result = parse_webhook(payload)

    assert result[0].type == IncomingType.INTERACTIVE_LIST
    assert result[0].reply_id == "tienda_online"


def test_parse_interactive_button_reply():
    payload = _envelope([{
        "from": "573001111111",
        "id": "wamid.btn",
        "type": "interactive",
        "interactive": {
            "type": "button_reply",
            "button_reply": {"id": "si", "title": "Sí"},
        },
    }])
    result = parse_webhook(payload)

    assert result[0].type == IncomingType.INTERACTIVE_BUTTON
    assert result[0].reply_id == "si"


def test_parse_image_is_unsupported():
    payload = _envelope([{
        "from": "573001111111",
        "id": "wamid.img",
        "type": "image",
        "image": {"id": "media-123"},
    }])
    result = parse_webhook(payload)

    assert result[0].type == IncomingType.UNSUPPORTED


def test_parse_status_event_returns_empty():
    payload = {
        "entry": [{
            "changes": [{
                "value": {"statuses": [{"id": "wamid.abc", "status": "delivered"}]}
            }]
        }]
    }
    assert parse_webhook(payload) == []


def test_parse_empty_payload():
    assert parse_webhook({}) == []


def test_parse_message_without_required_fields():
    payload = _envelope([{"type": "text", "text": {"body": "x"}}])  # sin id/from
    assert parse_webhook(payload) == []
