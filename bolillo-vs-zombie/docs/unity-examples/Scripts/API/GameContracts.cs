using System;

[Serializable] public sealed class GameCredentials { public string email; public string password; }
[Serializable] public sealed class GameEmail { public string email; }
[Serializable] public sealed class GameToken { public string token; }
[Serializable] public sealed class GameCustomer { public string id; }
[Serializable] public sealed class GameCustomerResponse { public GameCustomer customer; }
[Serializable] public sealed class GameEquip { public string character_code; }
[Serializable] public sealed class GameEquipped { public string equipped_character; }

[Serializable]
public sealed class GameCharacter
{
    public string code;
    public string name;
    public string description;
    public string ability_name;
    public string ability_description;
    public bool unlocked;
    public bool equipped;
}

[Serializable]
public sealed class GameCatalog
{
    public GameCharacter[] characters;
}

[Serializable]
public sealed class GameRun
{
    public string run_id;
    public string character_code;
    public int zombies_killed;
    public int duration_seconds;
}

[Serializable]
public sealed class GameRunResponse
{
    public bool created;
    public GameRun run;
}

[Serializable]
public sealed class GameProfile
{
    public long total_runs;
    public long total_zombies_killed;
    public int best_run;
    public long total_playtime_seconds;
    public string equipped_character;
    public string[] owned_characters;
}
