using System;
using System.Collections;
using System.Text;
using UnityEngine;
using UnityEngine.Networking;

public sealed class GameApiError
{
    public readonly long Status;
    public readonly string Message;
    public readonly bool Temporary;

    public GameApiError(long status, string message, bool temporary = false)
    {
        Status = status;
        Message = message;
        Temporary = temporary;
    }

    public override string ToString() => Status > 0 ? $"HTTP {Status} — {Message}" : Message;
}

public sealed class GameApiClient : MonoBehaviour
{
    [SerializeField] private string baseUrl = "";
    [SerializeField] private string publishableKey = "";
    [SerializeField, Min(1)] private int timeoutSeconds = 15;

    public string EnvironmentUrl => baseUrl.Trim().TrimEnd('/');

    public IEnumerator Health(Action<string> ok, Action<GameApiError> fail)
    {
        return Send(UnityWebRequest.kHttpVerbGET, "/health", null, false, null,
            (status, body) => ok($"HTTP {status} — backend disponible"), fail);
    }

    public IEnumerator Get<T>(string path, string jwt, Action<T> ok, Action<GameApiError> fail)
        where T : class
    {
        return Json(UnityWebRequest.kHttpVerbGET, path, null, true, jwt, ok, fail);
    }

    public IEnumerator Post<T>(string path, object body, bool store, string jwt, Action<T> ok,
        Action<GameApiError> fail) where T : class
    {
        return Json(UnityWebRequest.kHttpVerbPOST, path, JsonUtility.ToJson(body), store, jwt, ok, fail);
    }

    public IEnumerator SubmitRun(string json, string jwt, string expectedId,
        Action<GameRunResponse> ok, Action<GameApiError> fail)
    {
        return Send(UnityWebRequest.kHttpVerbPOST, "/store/game/runs", json, true, jwt,
            (status, body) =>
            {
                if (!TryRead(body, out GameRunResponse response) || response.run == null ||
                    !string.Equals(response.run.run_id, expectedId, StringComparison.OrdinalIgnoreCase) ||
                    !((status == 201 && response.created) || (status == 200 && !response.created)))
                {
                    fail(new GameApiError(status, "Confirmación de partida inválida. Conserva el UUID."));
                    return;
                }
                ok(response);
            }, fail);
    }

    private IEnumerator Json<T>(string method, string path, string json, bool store, string jwt,
        Action<T> ok, Action<GameApiError> fail) where T : class
    {
        return Send(method, path, json, store, jwt, (status, body) =>
        {
            if (TryRead(body, out T response)) ok(response);
            else fail(new GameApiError(status, "La respuesta está vacía o no contiene un objeto JSON válido."));
        }, fail);
    }

    private static bool TryRead<T>(string body, out T response) where T : class
    {
        response = null;
        if (string.IsNullOrWhiteSpace(body) || !body.TrimStart().StartsWith("{")) return false;
        try { response = JsonUtility.FromJson<T>(body); }
        catch (ArgumentException) { return false; }
        return response != null;
    }

    private IEnumerator Send(string method, string path, string json, bool store, string jwt,
        Action<long, string> ok, Action<GameApiError> fail)
    {
        if (!Uri.TryCreate(EnvironmentUrl, UriKind.Absolute, out Uri uri) ||
            (uri.Scheme != Uri.UriSchemeHttps &&
             !(uri.Scheme == Uri.UriSchemeHttp && uri.IsLoopback && Application.isEditor)) ||
            uri.AbsolutePath != "/" || !string.IsNullOrEmpty(uri.Query) ||
            !string.IsNullOrEmpty(uri.Fragment) || !string.IsNullOrEmpty(uri.UserInfo))
        {
            fail(new GameApiError(0, "Configura el origen HTTPS del backend, sin ruta ni credenciales."));
            yield break;
        }
        if (store && string.IsNullOrWhiteSpace(publishableKey))
        {
            fail(new GameApiError(0, "Configura la clave publicable del entorno."));
            yield break;
        }

        using (var request = new UnityWebRequest(EnvironmentUrl + path, method))
        {
            request.downloadHandler = new DownloadHandlerBuffer();
            request.timeout = Mathf.Max(1, timeoutSeconds);
            request.redirectLimit = 0;

            if (json != null)
            {
                request.uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(json));
                request.SetRequestHeader("Content-Type", "application/json");
            }
            if (store) request.SetRequestHeader("x-publishable-api-key", publishableKey.Trim());
            if (!string.IsNullOrEmpty(jwt)) request.SetRequestHeader("Authorization", "Bearer " + jwt);

            yield return request.SendWebRequest();
            long status = request.responseCode;
            if (request.result == UnityWebRequest.Result.Success && status >= 200 && status < 300)
            {
                ok(status, request.downloadHandler.text);
                yield break;
            }

            bool connection = request.result == UnityWebRequest.Result.ConnectionError;
            string message = connection
                ? "No hubo confirmación de la red. Revisa conexión, HTTPS o tiempo de espera."
                : "La API rechazó la solicitud o la respuesta no se pudo procesar.";
            fail(new GameApiError(status, message,
                connection || status == 408 || status == 429 || status >= 500));
        }
    }
}
