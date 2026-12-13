from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status


def wansi_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        import logging
        import traceback

        logging.getLogger("django.request").error(traceback.format_exc())
        return Response(
            {"error": {"code": "server_error", "message": str(exc), "fields": {}}},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    fields = {}
    message = "Request failed"
    code = "request_error"
    data = response.data
    if isinstance(data, list) and data:
        message = str(data[0])
        code = "validation_error"
    elif isinstance(data, dict):
        if "detail" in data:
            message = str(data["detail"])
            code = getattr(data["detail"], "code", code) or code
        elif "error" in data and isinstance(data["error"], dict):
            response.data = data
            return response
        else:
            fields = {k: v for k, v in data.items()}
            first = next(iter(fields.values()), None)
            if isinstance(first, list) and first:
                first = first[0]
            label = next(iter(fields.keys()), "")
            name = label.replace("_", " ")
            if not first:
                message = "Validation failed"
            elif str(first).lower().startswith(name.lower()):
                message = str(first)  # already names the field ("Password is incorrect.")
            else:
                message = f"{name.capitalize()}: {first}"
            if label == "non_field_errors":
                message = str(first)
            code = "validation_error"
    response.data = {"error": {"code": code, "message": message, "fields": fields}}
    return response
