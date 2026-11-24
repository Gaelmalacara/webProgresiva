using System;
using System.Collections;
using UnityEngine;

// Interfaz de prueba. No se incorpora a la escena de juego.
public sealed class GameDemo : MonoBehaviour
{
    [SerializeField] private GameApiClient api;
    [SerializeField] private GameAuth auth;
    [SerializeField] private GameSession game;

    private bool busy;
    private Vector2 scroll;
    private string email = "";
    private string password = "";
    private string feedback = "Configura la API y prueba la conexión.";
    private string equipped;
    private GameCharacter[] characters = Array.Empty<GameCharacter>();
    private GameProfile profile;

    private void Report(string message)
    {
        feedback = message;
        Debug.Log(message);
    }

    private void Fail(GameApiError error)
    {
        if (!auth.SignedIn) ClearView();
        Report(error.ToString());
    }

    private void ClearView()
    {
        characters = Array.Empty<GameCharacter>();
        profile = null;
        equipped = null;
    }

    private IEnumerator Execute(IEnumerator operation)
    {
        busy = true;
        try { yield return operation; }
        finally { busy = false; }
    }

    private void StartOperation(IEnumerator operation) => StartCoroutine(Execute(operation));

    private void StartAuth(bool register)
    {
        string enteredPassword = password;
        password = "";
        ClearView();
        Action success = () => Report("Sesión de cliente iniciada. Consulta los personajes.");
        StartOperation(register
            ? auth.Register(email, enteredPassword, success, Fail)
            : auth.Login(email, enteredPassword, success, Fail));
    }

    public void RefreshCatalog()
    {
        if (!busy && auth.SignedIn) StartOperation(LoadCatalog());
    }

    private IEnumerator LoadCatalog()
    {
        yield return game.Characters(catalog =>
        {
            characters = catalog.characters;
            equipped = Array.Find(characters, item => item != null && item.equipped)?.code;
            Report($"Catálogo recibido: {characters.Length} personajes.");
        }, Fail);
    }

    private IEnumerator EquipAndRefresh(string code)
    {
        bool saved = false;
        yield return game.Equip(code, result =>
        {
            equipped = result.equipped_character;
            saved = true;
        }, Fail);
        if (saved) yield return LoadCatalog();
    }

    private IEnumerator SendAndRefresh()
    {
        string confirmation = null;
        yield return game.SendPending(result =>
        {
            confirmation = result.created ? "Partida registrada (201)." : "Partida ya registrada (200).";
            Report(confirmation);
        }, Fail);
        if (confirmation != null) yield return LoadProfile(confirmation);
    }

    private IEnumerator LoadProfile(string prefix)
    {
        yield return game.Profile(result =>
        {
            profile = result;
            equipped = result.equipped_character;
            Report($"{prefix} Partidas: {result.total_runs}, zombis: {result.total_zombies_killed}.");
        }, Fail);
    }

    private void OnGUI()
    {
        float width = Mathf.Max(100f, Mathf.Min(650f, Screen.width - 24f));
        GUILayout.BeginArea(new Rect(12, 12, width, Mathf.Max(100, Screen.height - 24)));
        scroll = GUILayout.BeginScrollView(scroll);
        GUILayout.Label(feedback);
        GUI.enabled = !busy;
        if (GUILayout.Button("Comprobar /health")) StartOperation(api.Health(Report, Fail));

        if (!auth.SignedIn)
        {
            GUILayout.Label("Correo");
            email = GUILayout.TextField(email);
            GUILayout.Label("Contraseña");
            password = GUILayout.PasswordField(password, '*');
            if (GUILayout.Button("Iniciar sesión")) StartAuth(false);
            if (GUILayout.Button("Registrar cuenta nueva")) StartAuth(true);
        }
        else
        {
            if (GUILayout.Button("Cerrar sesión"))
            {
                auth.SignOut();
                ClearView();
                Report("Sesión cerrada.");
            }
            if (GUILayout.Button("Consultar personajes")) RefreshCatalog();
            foreach (GameCharacter character in characters)
            {
                if (character == null) continue;
                GUILayout.Label($"{character.name} ({character.code}) — {character.ability_name}");
                GUILayout.Label(character.description ?? "");
                GUILayout.Label(character.ability_description ?? "");
                if (!character.unlocked) GUILayout.Label("Bloqueado");
                else
                {
                    if (character.code == equipped) GUILayout.Label("Equipado");
                    if (GUILayout.Button("Equipar " + character.code))
                        StartOperation(EquipAndRefresh(character.code));
                }
            }

            if (!game.Playing && !game.Pending && GUILayout.Button("Simular partida"))
            {
                if (game.BeginRun(equipped))
                {
                    for (int i = 0; i < 3; i++) game.CountZombie();
                    game.FinishRun();
                    StartOperation(SendAndRefresh());
                }
                else Report("Consulta el catálogo y equipa un personaje antes de jugar.");
            }
            if (game.Pending && GUILayout.Button("Reenviar la misma partida"))
                StartOperation(SendAndRefresh());

            if (GUILayout.Button("Consultar estadísticas")) StartOperation(LoadProfile("Perfil actualizado."));
        }

        if (profile != null)
        {
            GUILayout.Label($"Partidas: {profile.total_runs} | Zombis: {profile.total_zombies_killed}");
            GUILayout.Label($"Mejor: {profile.best_run} | Tiempo total: {profile.total_playtime_seconds} s");
            GUILayout.Label("Equipado: " + (profile.equipped_character ?? "ninguno"));
            GUILayout.Label("Inventario: " + string.Join(", ", profile.owned_characters));
        }
        GUI.enabled = true;
        GUILayout.EndScrollView();
        GUILayout.EndArea();
    }
}
