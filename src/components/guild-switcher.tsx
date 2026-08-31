"use client";

export function GuildSwitcher(props: {
  guildId: string;
  guilds: { id: string; name: string; isDemo: boolean }[];
}) {
  return (
    <form>
      <label className="mr-2 text-xs uppercase tracking-wide text-muted" htmlFor="guild">
        Server
      </label>
      <select
        id="guild"
        name="guild"
        defaultValue={props.guildId}
        className="rounded-md border border-line bg-bg-elev px-2 py-1.5 text-sm"
        onChange={(event) => {
          event.currentTarget.form?.requestSubmit();
        }}
      >
        {props.guilds.map((guild) => (
          <option key={guild.id} value={guild.id}>
            {guild.name}
            {guild.isDemo ? " (sample)" : ""}
          </option>
        ))}
      </select>
    </form>
  );
}
