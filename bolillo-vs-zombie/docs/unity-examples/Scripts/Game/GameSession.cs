using System;
using System.Collections;
using UnityEngine;

public sealed class GameSession : MonoBehaviour
{
    [SerializeField] private GameApiClient api;
    [SerializeField] private GameAuth auth;

    private string activeRunId;
    private string characterCode;
    private string runAccount;
    private string runEnvironment;
    private double startedAt;
    private int kills;
    private string pendingJson;
    private bool sending;

    public bool Playing => activeRunId != null && pendingJson == null;
    public bool Pending => pendingJson != null;
    public string PendingRunId => Pending ? activeRunId : null;

    public IEnumerator Characters(Action<GameCatalog> ok, Action<GameApiError> fail)
    {
        if (!CheckSession(fail)) yield break;
        yield return api.Get<GameCatalog>("/store/game/characters", auth.SessionToken, value =>
        {
            if (value.characters == null) fail(new GameApiError(200, "El catálogo no contiene characters."));
            else ok(value);
        }, error => auth.HandleGameError(error, fail));
    }

    public IEnumerator Equip(string code, Action<GameEquipped> ok, Action<GameApiError> fail)
    {
        if (!CheckSession(fail)) yield break;
        yield return api.Post<GameEquipped>("/store/game/characters/equip",
            new GameEquip { character_code = code }, true, auth.SessionToken, value =>
            {
                if (string.IsNullOrEmpty(value.equipped_character))
                    fail(new GameApiError(200, "La respuesta de equipamiento está incompleta."));
                else ok(value);
            }, error => auth.HandleGameError(error, fail));
    }

    public IEnumerator Profile(Action<GameProfile> ok, Action<GameApiError> fail)
    {
        if (!CheckSession(fail)) yield break;
        yield return api.Get<GameProfile>("/store/game/profile", auth.SessionToken, value =>
        {
            if (value.owned_characters == null)
                fail(new GameApiError(200, "La respuesta de estadísticas está incompleta."));
            else ok(value);
        }, error => auth.HandleGameError(error, fail));
    }

    public bool BeginRun(string equippedCode)
    {
        if (!auth.SignedIn || activeRunId != null || string.IsNullOrWhiteSpace(equippedCode)) return false;
        string code = equippedCode.Trim();
        if (code.Length > 100) return false;

        activeRunId = Guid.NewGuid().ToString("D");
        characterCode = code;
        runAccount = auth.AccountEmail;
        runEnvironment = api.EnvironmentUrl;
        startedAt = Time.realtimeSinceStartupAsDouble;
        kills = 0;
        return true;
    }

    public void CountZombie()
    {
        if (Playing && kills < 1000000) kills++;
    }

    public bool FinishRun()
    {
        if (!Playing) return false;
        int duration = (int)Math.Min(86400d, Math.Floor(Time.realtimeSinceStartupAsDouble - startedAt));
        pendingJson = JsonUtility.ToJson(new GameRun
        {
            run_id = activeRunId,
            character_code = characterCode,
            zombies_killed = kills,
            duration_seconds = duration
        });
        return true;
    }

    public IEnumerator SendPending(Action<GameRunResponse> ok, Action<GameApiError> fail)
    {
        if (!Pending || sending)
        {
            fail(new GameApiError(0, "No hay una partida pendiente disponible para enviar."));
            yield break;
        }
        if (!CheckSession(fail)) yield break;
        if (!string.Equals(runAccount, auth.AccountEmail, StringComparison.Ordinal) ||
            !string.Equals(runEnvironment, api.EnvironmentUrl, StringComparison.Ordinal))
        {
            fail(new GameApiError(0, "Vuelve al mismo entorno y entra con el mismo correo de la partida."));
            yield break;
        }

        sending = true;
        try
        {
            yield return api.SubmitRun(pendingJson, auth.SessionToken, activeRunId, value =>
            {
                activeRunId = null;
                pendingJson = null;
                runAccount = null;
                runEnvironment = null;
                characterCode = null;
                ok(value);
            }, error => auth.HandleGameError(error, fail));
        }
        finally { sending = false; }
    }

    private bool CheckSession(Action<GameApiError> fail)
    {
        if (auth.SignedIn) return true;
        fail(new GameApiError(0, "Inicia sesión para continuar."));
        return false;
    }
}
