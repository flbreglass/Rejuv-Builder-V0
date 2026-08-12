import { useEffect, useMemo, useState, type CSSProperties } from "react";

const assetPath = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

type Source = { source?: string; route: string; location: string; availability: string; notes: string };
type Pokemon = { id: string; name: string; types: string[]; spriteUrl: string; oneTime: boolean; oneTimeReason: string; routes: string[]; encounters: Source[] };
type Option = { id: string; name: string; sources: Source[] };
type Data = { meta: { note: string }; pokemon: Pokemon[]; moves: Option[]; items: Option[]; natures: string[]; abilities: string[] };
type LearnsetMove = { name: string; method: "level" | "tm" | "tutor" | "egg"; detail: string };
type Learnsets = { source: string; pokemon: Record<string, { wikiUrl: string; moves: LearnsetMove[] }> };
type Member = {
  pokemon: string;
  nickname: string;
  item: string;
  ability: string;
  nature: string;
  level: number;
  moves: string[];
  evs: Record<string, number>;
  ivs: Record<string, number>;
};

const stats = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
const blankMember = (): Member => ({
  pokemon: "", nickname: "", item: "", ability: "", nature: "Serious", level: 100,
  moves: ["", "", "", ""],
  evs: { HP: 0, Atk: 0, Def: 0, SpA: 0, SpD: 0, Spe: 0 },
  ivs: { HP: 0, Atk: 0, Def: 0, SpA: 0, SpD: 0, Spe: 0 },
});

const commonItems = [
  "Leftovers", "Life Orb", "Choice Band", "Choice Specs", "Choice Scarf", "Focus Sash", "Assault Vest", "Heavy-Duty Boots", "Rocky Helmet", "Expert Belt", "Black Sludge", "Eviolite", "Light Clay", "Mental Herb", "White Herb", "Air Balloon", "Sitrus Berry", "Lum Berry",
  "Flame Plate", "Splash Plate", "Meadow Plate", "Zap Plate", "Icicle Plate", "Fist Plate", "Toxic Plate", "Earth Plate", "Sky Plate", "Mind Plate", "Insect Plate", "Stone Plate", "Spooky Plate", "Draco Plate", "Dread Plate", "Iron Plate", "Pixie Plate", "Blank Plate",
];
const milestones = [
  [1, "Before Badge 1 · Venam"], [2, "Before Badge 2 · Keta"], [3, "Before Badge 3 · Marianette"],
  [4, "Before Badge 4 · Narcissa"], [5, "Before Badge 5 · Valarie"], [6, "Before Badge 6 · Crawli"],
  [7, "Before Badge 7 · Angie"], [8, "Before Badge 8 · Amber"], [9, "Before Badge 9 · Erick"],
  [10, "Before Badge 10 · Flora / Florin"], [11, "Before Badge 11 · Magenta & Neon"], [12, "Before Badge 12 · Souta"],
  [13, "Before Badge 13 · Adam"], [14, "Before Badge 14 · Ryland"], [15, "Before Badge 15 · Saki"],
  [16, "Chapter 16 · Allen & Alice"], [18, "Chapter 18 · Damien"], [19, "Act 3 / Endgame"],
] as const;

const availabilityRank = (value: string) => value.toLowerCase().includes("act 3") ? 19 : Number(value.match(/\d+/)?.[0] || 99);
const typeColors: Record<string, string> = {
  Normal: "#747782", Fire: "#c94f2c", Water: "#347fbd", Electric: "#c59a14", Grass: "#3f914b", Ice: "#3da0b0",
  Fighting: "#a83b38", Poison: "#87428f", Ground: "#a76630", Flying: "#6783bd", Psychic: "#bd456e", Bug: "#70862b",
  Rock: "#81703e", Ghost: "#565389", Dragon: "#485ba0", Dark: "#47404e", Steel: "#587d87", Fairy: "#c56698",
};

function routeLabel(routes: string[]) {
  return `${routes.includes("Paragon") ? "P" : ""}${routes.includes("Renegade") ? "R" : ""}`;
}

function initials(name: string) {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "?";
}

function pokemonDbSprite(name: string) {
  const regional = name.match(/^([AGH])\.\s+(.+)$/);
  const region = regional ? ({ A: "alolan", G: "galarian", H: "hisuian" } as const)[regional[1] as "A" | "G" | "H"] : "";
  const base = regional?.[2] || name;
  const special: Record<string, string> = {
    "50% Zygarde": "zygarde-50",
    "Basculin (White Stripe)": "basculin-white-striped",
    "Red Stripe Basculin": "basculin",
    "Fan Rotom": "rotom-fan", "Frost Rotom": "rotom-frost", "Heat Rotom": "rotom-heat", "Mow Rotom": "rotom-mow", "Wash Rotom": "rotom-wash",
    "Plant Cloak Wormadam": "wormadam-plant", "Sandy Cloak Wormadam": "wormadam-sandy", "Trash Cloak Wormadam": "wormadam-trash",
  };
  const slug = special[name] || `${base.toLowerCase().normalize("NFD").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}${region ? `-${region}` : ""}`;
  return `https://img.pokemondb.net/sprites/home/normal/${slug}.png`;
}

function PokemonSprite({ pokemon, className, tone }: { pokemon?: Pokemon; className: string; tone: number }) {
  const [attempt, setAttempt] = useState(0);
  const name = pokemon?.name || "";
  useEffect(() => setAttempt(0), [pokemon?.id]);
  const source = !pokemon ? "" : attempt === 0 ? (pokemon.spriteUrl || pokemonDbSprite(name)) : attempt === 1 && pokemon.spriteUrl ? pokemonDbSprite(name) : "";
  return <span className={`${className} tone-${tone}`}>{source ? <img key={source} src={source} alt={`${name} sprite`} onError={() => setAttempt((current) => current + 1)} /> : initials(name)}</span>;
}

export default function Home() {
  const [data, setData] = useState<Data | null>(null);
  const [learnsets, setLearnsets] = useState<Learnsets | null>(null);
  const [team, setTeam] = useState<Member[]>(Array.from({ length: 6 }, blankMember));
  const [active, setActive] = useState(0);
  const [route, setRoute] = useState("All Routes");
  const [progress, setProgress] = useState(99);
  const [query, setQuery] = useState("");
  const [oneTimeOnly, setOneTimeOnly] = useState(false);
  const [naturalMovesOnly, setNaturalMovesOnly] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch(assetPath("data/rejuvenation.json")).then((response) => response.json()).then(setData);
    fetch(assetPath("data/learnsets.json")).then((response) => response.json()).then(setLearnsets);
    const stored = localStorage.getItem("rejuvenation-team");
    if (stored) try {
      const parsed = JSON.parse(stored) as Partial<Member>[];
      const restored = parsed.slice(0, 6).map((entry) => { const blank = blankMember(); return { ...blank, ...entry, pokemon: entry.pokemon === "Hisuian Samurott" ? "H. Samurott" : entry.pokemon || "", evs: { ...blank.evs, ...entry.evs }, ivs: { ...blank.ivs, ...entry.ivs } }; });
      setTeam([...restored, ...Array.from({ length: 6 - restored.length }, blankMember)]);
    } catch { /* ignore invalid prior save */ }
    localStorage.removeItem("rejuvenation-ace");
  }, []);

  useEffect(() => {
    localStorage.setItem("rejuvenation-team", JSON.stringify(team));
  }, [team]);

  const member = team[active];
  const selectedPokemon = data?.pokemon.find((p) => p.name === member.pokemon);
  const selectedLearnset = selectedPokemon ? learnsets?.pokemon[selectedPokemon.id] : undefined;
  const availableMoves = useMemo(() => {
    if (!selectedLearnset?.moves.length) return [];
    return selectedLearnset.moves.filter((move) => !naturalMovesOnly || (move.method === "level" && Number(move.detail.match(/\d+/)?.[0] || 0) <= member.level));
  }, [selectedLearnset, naturalMovesOnly, member.level]);
  const moveDetails = useMemo(() => new Map((selectedLearnset?.moves || []).map((move) => [move.name.toLowerCase(), move])), [selectedLearnset]);
  const evTotal = Object.values(member.evs).reduce((sum, value) => sum + value, 0);
  const evRemaining = Math.max(0, 510 - evTotal);
  const filteredPokemon = useMemo(() => {
    if (!data) return [];
    const needle = query.toLowerCase();
    return data.pokemon.filter((p) => {
      const routeEncounters = p.encounters.filter((encounter) => route === "All Routes" || encounter.route === route);
      const availableNow = progress === 99 || routeEncounters.some((encounter) => availabilityRank(encounter.availability) <= progress);
      const matchesSearch = !needle || p.name.toLowerCase().includes(needle) || p.types.some((type) => type.toLowerCase().includes(needle));
      return routeEncounters.length > 0 && availableNow && matchesSearch && (!oneTimeOnly || p.oneTime);
    }).slice(0, 120);
  }, [data, query, route, progress, oneTimeOnly]);

  const itemNames = useMemo(() => [...new Set([...(data?.items.map((item) => item.name) ?? []), ...commonItems])].sort(), [data]);
  const update = (patch: Partial<Member>) => setTeam((current) => current.map((entry, index) => index === active ? { ...entry, ...patch } : entry));
  const updateMove = (index: number, value: string) => update({ moves: member.moves.map((move, moveIndex) => moveIndex === index ? value : move) });
  const updateEv = (stat: string, value: number) => {
    const otherTotal = evTotal - member.evs[stat];
    update({ evs: { ...member.evs, [stat]: Math.max(0, Math.min(252, 510 - otherTotal, value || 0)) } });
  };
  const updateIv = (stat: string, value: number) => update({ ivs: { ...member.ivs, [stat]: Math.max(0, Math.min(31, value || 0)) } });

  const choosePokemon = (pokemon: Pokemon) => {
    update({ pokemon: pokemon.name, nickname: member.nickname || pokemon.name });
    setPickerOpen(false);
    setQuery("");
    setOneTimeOnly(false);
  };

  const exportTeam = () => team.filter((slot) => slot.pokemon).map((slot) => {
    const title = `${slot.nickname && slot.nickname !== slot.pokemon ? `${slot.nickname} (${slot.pokemon})` : slot.pokemon}${slot.item ? ` @ ${slot.item}` : ""}`;
    const evs = stats.filter((stat) => slot.evs[stat]).map((stat) => `${slot.evs[stat]} ${stat}`).join(" / ");
    const ivs = stats.map((stat) => `${slot.ivs[stat]} ${stat}`).join(" / ");
    return [title, slot.ability && `Ability: ${slot.ability}`, `Level: ${slot.level}`, evs && `EVs: ${evs}`, `IVs: ${ivs}`, `${slot.nature} Nature`, ...slot.moves.filter(Boolean).map((move) => `- ${move}`)].filter(Boolean).join("\n");
  }).join("\n\n");

  const copyTeam = async () => {
    await navigator.clipboard.writeText(exportTeam());
    setToast("Team copied in Showdown format");
    setTimeout(() => setToast(""), 2200);
  };

  if (!data) return <main className="loading"><div className="loader-ball" /><p>Opening the Aevium archives…</p></main>;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <img className="brand-logo" src={assetPath("rejuvenation-logo.png")} alt="Rejuvenation logo" />
          <div><p className="eyebrow">Pokémon Rejuvenation</p><h1>Team Builder</h1></div>
        </div>
        <div className="header-actions">
          <select aria-label="Game route" value={route} onChange={(event) => setRoute(event.target.value)}>
            {['All Routes', 'Main Story', 'Paragon', 'Renegade', 'New Game+'].map((value) => <option key={value}>{value}</option>)}
          </select>
          <select aria-label="Story progress" value={progress} onChange={(event) => setProgress(Number(event.target.value))}>
            <option value={99}>Full game availability</option>
            {milestones.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button className="button ghost" disabled title="Import is temporarily disabled">Import</button>
          <button className="button primary" onClick={copyTeam}>Export Team</button>
        </div>
      </header>

      <div className="workspace">
        <aside className="team-rail" aria-label="Team slots">
          <div className="rail-heading"><span>Your team</span></div>
          {team.map((slot, index) => (
            <div className="team-slot-wrap" key={index}>
              <button className={`team-slot ${index === active ? "active" : ""} ${slot.pokemon ? "filled" : ""}`} style={{ "--slot-color": typeColors[data.pokemon.find((pokemon) => pokemon.name === slot.pokemon)?.types[0] || ""] || "#3b3b59" } as CSSProperties} onClick={() => setActive(index)}>
                <PokemonSprite pokemon={data.pokemon.find((pokemon) => pokemon.name === slot.pokemon)} className="mon-avatar" tone={index} />
                <span className="slot-copy"><strong>{slot.pokemon || `Slot ${index + 1}`}</strong><small>{slot.pokemon ? `${slot.item || "No held item"} · Lv. ${slot.level}` : "Choose a Pokémon"}</small></span>
              </button>
            </div>
          ))}
          <button className="button danger-action clear-team" onClick={() => { setTeam(Array.from({ length: 6 }, blankMember)); setActive(0); }}>Clear Team</button>
        </aside>

        <section className="editor">
          <div className="editor-heading">
            <div><p className="eyebrow">Slot {active + 1}</p><h2>{member.pokemon || "Choose your Pokémon"}</h2></div>
            {member.pokemon && <button className="button danger-action" onClick={() => update(blankMember())}>Remove</button>}
          </div>

          <div className="pokemon-choice" onClick={() => setPickerOpen(true)} role="button" tabIndex={0} onKeyDown={(event) => event.key === "Enter" && setPickerOpen(true)}>
            <PokemonSprite pokemon={selectedPokemon} className="hero-avatar" tone={active} />
            <div><small>Pokémon</small><strong>{member.pokemon || "Search 844 obtainable Pokémon"}</strong>{selectedPokemon && <div className="type-row">{selectedPokemon.types.length ? selectedPokemon.types.map((type) => <span key={type} className={`type type-${type.toLowerCase()}`}>{type}</span>) : <span className="type type-unknown">Custom form</span>}{selectedPokemon.oneTime && <span className="one-time-badge">One-time capture</span>}</div>}<p>{selectedPokemon ? `${selectedPokemon.encounters[0]?.location} · ${selectedPokemon.encounters[0]?.availability}` : "Filtered by story route and guide availability"}</p>{selectedPokemon?.oneTime && <p className="capture-warning">◆ Save before this encounter. {selectedPokemon.oneTimeReason}.</p>}</div>
            <span className="chevron">⌄</span>
          </div>

          <div className="form-grid">
            <label>Nickname<input value={member.nickname} onChange={(event) => update({ nickname: event.target.value })} placeholder="Optional nickname" /></label>
            <label>Held item<input list="item-options" value={member.item} onChange={(event) => update({ item: event.target.value })} placeholder="Select or type an item" /></label>
            <label>Ability<input list="ability-options" value={member.ability} onChange={(event) => update({ ability: event.target.value })} placeholder="Select or type an ability" /></label>
            <label>Nature<select value={member.nature} onChange={(event) => update({ nature: event.target.value })}>{data.natures.map((nature) => <option key={nature}>{nature}</option>)}</select></label>
            <label>Level<input type="number" min="1" max="100" value={member.level} onChange={(event) => update({ level: Math.max(1, Math.min(100, Number(event.target.value))) })} /></label>
          </div>

          <div className="section-title move-title"><div><h3>Moveset</h3><p>{selectedPokemon ? "Rejuvenation Wiki compatibility and acquisition methods." : "Choose a Pokémon to load its compatible moves."}</p></div></div>
          {selectedPokemon && <div className="move-tools">
            <button type="button" className={`natural-filter ${naturalMovesOnly ? "active" : ""}`} aria-pressed={naturalMovesOnly} onClick={() => setNaturalMovesOnly((current) => !current)}>Natural Moves Only</button>
            {selectedLearnset?.wikiUrl && <a href={selectedLearnset.wikiUrl} target="_blank" rel="noreferrer">Full learnset on Rejuvenation Wiki ↗</a>}
          </div>}
          {selectedPokemon && selectedLearnset && !selectedLearnset.moves.length && <p className="learnset-notice">This form does not have a verified wiki learnset. Manual entry is still available.</p>}
          <div className="moves-grid">
            {member.moves.map((move, index) => { const detail = moveDetails.get(move.toLowerCase()); return <label key={index}><span className="move-number">{index + 1}</span><span className="move-entry"><input list="move-options" value={move} onChange={(event) => updateMove(index, event.target.value)} placeholder={selectedPokemon ? "Choose a compatible move" : "Choose a Pokémon first"} />{move && <small className={`move-source ${detail?.method || "unknown"}`}>{detail ? detail.method === "level" ? (detail.detail === "Level 0" ? "Evolution" : detail.detail) : detail.method === "tm" ? `TM ${detail.detail.replace(/\D/g, "")}` : detail.method === "tutor" ? "Move Tutor" : "Egg Move" : "Not verified for this Pokémon"}</small>}</span></label>; })}
          </div>

          <div className="section-title stat-title"><div><h3>Effort Values</h3><p>Set EVs with a maximum of 252 per stat and 510 total.</p></div><div className="ev-remaining"><span>Remaining</span><strong>{evRemaining}</strong></div></div>
          <div className="stat-grid">
            <div className="stat-grid-head"><span>Stat</span><span>EVs</span><span>Adjustment</span><span>IVs</span></div>
            {stats.map((stat) => <label key={stat} className="stat-row"><strong>{stat}</strong><input className="stat-number" type="number" min="0" max="252" value={member.evs[stat]} onChange={(event) => updateEv(stat, Number(event.target.value))} /><input className="stat-slider" aria-label={`${stat} EVs`} type="range" min="0" max="252" value={member.evs[stat]} onChange={(event) => updateEv(stat, Number(event.target.value))} /><input className="stat-number" aria-label={`${stat} IVs`} type="number" min="0" max="31" value={member.ivs[stat]} onChange={(event) => updateIv(stat, Number(event.target.value))} /></label>)}
          </div>
        </section>

        <aside className="summary-panel">
          <div className="source-card disclaimer-card"><span>Guide v14</span><h3>Move guidance</h3><p>Moves are checked against the Rejuvenation Wiki. Custom forms without a verified page remain available for manual entry. This is a work in progress and may not always be correct. Always check the wiki.</p></div>
          <div className="sources-card"><h3>Sources</h3><a href="https://rejuvenation.wiki.gg/wiki/Rejuvenation_Wiki" target="_blank" rel="noreferrer">Rejuv Wiki <span>↗</span></a><a href="https://pokemonshowdown.com/" target="_blank" rel="noreferrer">Pokémon Showdown <span>↗</span></a><a href="https://docs.google.com/spreadsheets/" target="_blank" rel="noreferrer" title="Original workbook supplied for this project">Google Sheet document <span>↗</span></a><a href="https://pokemondb.net/" target="_blank" rel="noreferrer">PokémonDB <span>↗</span></a></div>
        </aside>
      </div>

      <datalist id="item-options">{itemNames.map((item) => <option key={item} value={item} />)}</datalist>
      <datalist id="ability-options">{data.abilities.map((ability) => <option key={ability} value={ability} />)}</datalist>
      <datalist id="move-options">{(selectedPokemon && selectedLearnset ? availableMoves : data.moves).map((move) => <option key={`${move.name}-${"method" in move ? move.method : move.id}`} value={move.name} label={"method" in move ? `${move.name} · ${move.method === "level" ? move.detail === "Level 0" ? "Evolution" : move.detail : move.method === "tm" ? `TM ${move.detail.replace(/\D/g, "")}` : move.method === "tutor" ? "Move Tutor" : "Egg Move"}` : undefined} />)}</datalist>

      {pickerOpen && <div className="modal-backdrop" onMouseDown={() => setPickerOpen(false)}>
        <section className="picker-modal" onMouseDown={(event) => event.stopPropagation()}>
          <div className="modal-head"><div><p className="eyebrow">Aevium Pokédex</p><h2>Choose a Pokémon</h2></div><button onClick={() => setPickerOpen(false)} aria-label="Close">×</button></div>
          <div className="picker-filters">
            <div className="search-box"><span>⌕</span><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or type, like Water…" /></div>
            <button className={`one-time-filter ${oneTimeOnly ? "active" : ""}`} type="button" aria-pressed={oneTimeOnly} onClick={() => setOneTimeOnly((current) => !current)}>One-Time Encounters</button>
          </div>
          <p className="result-count">Showing {filteredPokemon.length} results for {route}{progress !== 99 ? " at your selected progress" : ""}</p>
          <div className="pokemon-results">{filteredPokemon.map((pokemon, index) => { const encounter = pokemon.encounters.find((entry) => route === "All Routes" || entry.route === route) || pokemon.encounters[0]; const label = routeLabel(pokemon.routes); return <button key={pokemon.id} onClick={() => choosePokemon(pokemon)}><PokemonSprite pokemon={pokemon} className="result-avatar" tone={index % 6} /><span><strong>{pokemon.name}</strong><span className="result-types">{pokemon.types.map((type) => <i key={type} className={`type type-${type.toLowerCase()}`}>{type}</i>)}{pokemon.oneTime && <i className="one-time-badge">One-time</i>}</span><small>{encounter?.location} · {encounter?.availability}</small></span>{label && <em>{label}</em>}</button>; })}</div>
        </section>
      </div>}

      {toast && <div className="toast">✓ {toast}</div>}
    </main>
  );
}
