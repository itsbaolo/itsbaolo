// Disegna le statistiche del profilo in stile terminale, contando anche i commit delle repo private.
// Uso: node scripts/schede.mjs <cartella>   (serve `gh` già autenticato)
import {execFile} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {promisify} from 'node:util';

const FUSO = 'Europe/Rome';
const MAX_LINGUAGGI = 5;
const esegui = promisify(execFile);
const gh = async (...args) => {
    try {
        return (await esegui('gh', ['api', ...args], {maxBuffer: 1 << 26})).stdout;
    } catch (e) {
        // I registri di GitHub Actions sono pubblici: l'errore originale conterrebbe il nome della repo.
        throw new Error(`Richiesta a GitHub fallita (${/HTTP \d+/.exec(e.stderr ?? '')?.[0] ?? 'nessun codice'})`);
    }
};
const gql = async query => JSON.parse(await gh('graphql', '-f', `query=${query}`)).data.viewer;
const conta = (v, chiave) => v.reduce((m, x) => m.set(chiave(x), (m.get(chiave(x)) ?? 0) + 1), new Map());

// ---------- dati ----------
async function leggi() {
    const io = await gql(`{viewer{
        login repositories(first:100,isFork:false,ownerAffiliations:OWNER){totalCount nodes{name isPrivate isEmpty primaryLanguage{name}}}
    }}`);
    const repo = io.repositories.nodes;
    // shortcut: solo le prime 100 repo, aggiungere la paginazione se si superano
    if (io.repositories.totalCount > repo.length) throw new Error('Più di 100 repo: serve la paginazione');
    if (!repo.some(r => r.isPrivate)) throw new Error('Repo private non visibili: controllare il token');

    const formato = new Intl.DateTimeFormat('en-CA', {timeZone: FUSO, hourCycle: 'h23', hour: '2-digit'});
    const commit = (
        await Promise.all(
            repo.filter(r => !r.isEmpty).map(async r => {
                const date = await gh('--paginate', `repos/${io.login}/${r.name}/commits?per_page=100`,
                    '--jq', `.[]|select(.author.login=="${io.login}")|.commit.author.date`);
                return date.split('\n').filter(Boolean).map(d => {
                    const p = Object.fromEntries(formato.formatToParts(new Date(d)).map(x => [x.type, x.value]));
                    return {ora: +p.hour, lingua: r.primaryLanguage?.name ?? 'Other'};
                });
            })
        )
    ).flat();

    return {commit, privati: repo.filter(r => r.isPrivate).map(r => r.name)};
}

// ---------- disegno ----------
const TEMI = {
    dark: {testo: '#f0f6fc', tenue: '#9198a1', barra: '#8fb8a8', vuoto: '#3d444d'},
    light: {testo: '#1f2328', tenue: '#59636e', barra: '#3d7463', vuoto: '#d1d9e0'}
};
const f = n => String(+n.toFixed(1));
const xml = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

const foglio = (t, titolo, corpo) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="190" viewBox="0 0 400 190" role="img" aria-label="${xml(titolo)}">
<style>text{font:14px ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace;fill:${t.testo}}.t{fill:${t.tenue}}</style>
<text x="0" y="16" class="t">${xml(titolo)}</text>
${corpo}
</svg>
`;

function linguaggi(commit, t) {
    const ordina = v => [...conta(v, l => l)].sort((a, b) => b[1] - a[1]);
    const classifica = ordina(commit.map(c => c.lingua)).map(([l]) => l);
    // Stessa regola della versione 1, così i due profili mostrano gli stessi gruppi.
    const prime = new Set(classifica.length > MAX_LINGUAGGI ? classifica.filter(l => l !== 'Other').slice(0, MAX_LINGUAGGI - 1) : classifica);
    const voci = ordina(commit.map(c => (prime.has(c.lingua) ? c.lingua : 'Other')));
    const righe = voci.map(([l, n], i) => {
        const y = 48 + i * 25, largo = Math.max(2, (n / Math.max(...voci.map(v => v[1]))) * 232);
        return `<text x="0" y="${y}">${xml(l)}</text><rect x="100" y="${y - 12}" width="${f(largo)}" height="15" fill="${t.barra}"/><text x="${f(110 + largo)}" y="${y}">${n}</text>`;
    });
    return foglio(t, 'commits by language', `${righe.join('')}<text x="0" y="${48 + voci.length * 25}" class="t">${commit.length} in total, private work included</text>`);
}

function ore(commit, t) {
    const n = Array.from({length: 24}, (_, o) => commit.filter(c => c.ora === o).length), max = Math.max(...n), base = 162;
    const barre = n.map((v, o) => {
        const h = v ? Math.max(2, (v / max) * 104) : 2;
        return `<rect x="${o * 16.5}" y="${f(base - h)}" width="13" height="${f(h)}" fill="${v ? t.barra : t.vuoto}"/>`;
    });
    const p = n.indexOf(max);
    return foglio(t, 'commits by hour, Italian time', `${barre.join('')}<text x="${f(p * 16.5 + 6.5)}" y="${base - 110}" text-anchor="middle">${max}</text>${[0, 6, 12, 18, 23].map(o => `<text x="${f(o * 16.5 + 6.5)}" y="183" text-anchor="middle" class="t">${o}</text>`).join('')}`);
}

try {
    const uscita = process.argv[2];
    if (!uscita) throw new Error('Manca la cartella di uscita');
    const {commit, privati} = await leggi();
    if (!commit.length) throw new Error('Nessun commit trovato');
    const file = Object.entries(TEMI).flatMap(([nome, t]) => [
        [`linguaggi-${nome}.svg`, linguaggi(commit, t)],
        [`ore-${nome}.svg`, ore(commit, t)]
    ]);
    // Le immagini sono pubbliche: nessun nome di repo privata deve finirci dentro.
    for (const [nome, svg] of file)
        if (privati.some(r => svg.includes(r))) throw new Error(`Nome di repo privata in ${nome}: non scrivo nulla`);
    mkdirSync(uscita, {recursive: true});
    file.forEach(([nome, svg]) => writeFileSync(`${uscita}/${nome}`, svg));
    console.log(`${file.length} immagini, ${commit.length} commit`);
} catch (e) {
    console.error(e.message);
    process.exit(1);
}
