using System;
using System.Collections;
using UnityEngine;

public sealed class GameAuth : MonoBehaviour
{
    [SerializeField] private GameApiClient api;
    private string jwt;
    public bool SignedIn => !string.IsNullOrEmpty(jwt);
    public string AccountEmail { get; private set; }

    public void SignOut()
    {
        jwt = null;
        AccountEmail = null;
    }

    public IEnumerator Login(string email, string password, Action ok, Action<GameApiError> fail)
    {
        SignOut();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
        {
            fail(new GameApiError(0, "Introduce correo y contraseña."));
            yield break;
        }
        GameToken result = null;
        string account = email.Trim();
        yield return api.Post<GameToken>("/auth/customer/emailpass",
            new GameCredentials { email = account, password = password },
            false, null, value => result = value, error =>
            {
                if (error.Status == 401) fail(new GameApiError(401, "Revisa el correo y la contraseña."));
                else fail(error);
            });
        if (result == null) yield break;
        if (string.IsNullOrWhiteSpace(result.token))
        {
            fail(new GameApiError(200, "El login respondió sin token."));
            yield break;
        }

        // Comprueba con la API que la identidad tiene acceso como cliente.
        GameCatalog catalog = null;
        yield return api.Get<GameCatalog>("/store/game/characters", result.token,
            value => catalog = value, fail);
        if (catalog == null) yield break;
        if (catalog.characters == null)
        {
            fail(new GameApiError(200, "La respuesta del catálogo no contiene characters."));
            yield break;
        }
        jwt = result.token;
        AccountEmail = account;
        ok();
    }

    public IEnumerator Register(string email, string password, Action ok, Action<GameApiError> fail)
    {
        SignOut();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
        {
            fail(new GameApiError(0, "Introduce correo y contraseña."));
            yield break;
        }

        email = email.Trim();
        GameToken registration = null;
        yield return api.Post<GameToken>("/auth/customer/emailpass/register",
            new GameCredentials { email = email, password = password }, false, null,
            value => registration = value, fail);
        if (registration == null) yield break;
        if (string.IsNullOrWhiteSpace(registration.token))
        {
            fail(new GameApiError(200, "El registro respondió sin token."));
            yield break;
        }

        GameCustomerResponse profile = null;
        yield return api.Post<GameCustomerResponse>("/store/customers", new GameEmail { email = email },
            true, registration.token, value => profile = value, fail);
        if (profile == null) yield break;
        if (string.IsNullOrWhiteSpace(profile.customer?.id))
        {
            fail(new GameApiError(200, "El alta no devolvió un Customer con id."));
            yield break;
        }
        yield return Login(email, password, ok, fail);
    }

    public string SessionToken => jwt;

    public void HandleGameError(GameApiError error, Action<GameApiError> fail)
    {
        if (error.Status == 401)
        {
            SignOut();
            fail(new GameApiError(401, "La sesión no es válida. Vuelve a iniciar sesión."));
            return;
        }
        fail(error);
    }
}
