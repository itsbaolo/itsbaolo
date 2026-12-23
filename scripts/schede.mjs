// Disegna la galassia e i grafici del profilo: ogni stella è un commit, anche delle repo private.
// Uso: node scripts/schede.mjs <cartella>   (serve `gh` già autenticato)
import {execFile} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {promisify} from 'node:util';

const FUSO = 'Europe/Rome';
const MAX_STELLE = 400;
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
const somma = v => v.reduce((a, b) => a + b, 0);
const conta = (v, chiave) => v.reduce((m, x) => m.set(chiave(x), (m.get(chiave(x)) ?? 0) + 1), new Map());

// ---------- dati ----------
async function leggi() {
    const io = await gql(`{viewer{
        login pullRequests{totalCount} issues{totalCount}
        repositoriesContributedTo(includeUserRepositories:true,contributionTypes:[COMMIT,ISSUE,PULL_REQUEST,REPOSITORY]){totalCount}
        repositories(first:100,isFork:false,ownerAffiliations:OWNER){totalCount nodes{name isPrivate isEmpty stargazerCount primaryLanguage{name}}}
        contributionsCollection{contributionYears}
    }}`);
    const repo = io.repositories.nodes;
    // shortcut: solo le prime 100 repo, aggiungere la paginazione se si superano
    if (io.repositories.totalCount > repo.length) throw new Error('Più di 100 repo: serve la paginazione');
    if (!repo.some(r => r.isPrivate)) throw new Error('Repo private non visibili: controllare il token');

    const anni = await gql(
        `{viewer{${io.contributionsCollection.contributionYears
            .map(a => `a${a}:contributionsCollection(from:"${a}-01-01T00:00:00Z",to:"${a}-12-31T23:59:59Z"){contributionCalendar{totalContributions}}`)
            .join(' ')}}}`
    );
    const formato = new Intl.DateTimeFormat('en-CA', {timeZone: FUSO, hourCycle: 'h23', year: 'numeric', month: '2-digit', hour: '2-digit'});
    const commit = (
        await Promise.all(
            repo.filter(r => !r.isEmpty).map(async r => {
                const date = await gh('--paginate', `repos/${io.login}/${r.name}/commits?per_page=100`,
                    '--jq', `.[]|select(.author.login=="${io.login}")|.commit.author.date`);
                return date.split('\n').filter(Boolean).map(d => {
                    const p = Object.fromEntries(formato.formatToParts(new Date(d)).map(x => [x.type, x.value]));
                    return {quando: +new Date(d), ora: +p.hour, mese: `${p.year}-${p.month}`, lingua: r.primaryLanguage?.name ?? 'Other'};
                });
            })
        )
    ).flat().sort((a, b) => a.quando - b.quando);

    return {
        commit,
        repoPerLingua: conta(repo, r => r.primaryLanguage?.name ?? 'Other'),
        numeri: [
            [somma(Object.values(anni).map(a => a.contributionCalendar.totalContributions)), 'contributions'],
            [commit.length, 'commits'],
            [repo.length, 'repositories of my own'],
            [io.repositoriesContributedTo.totalCount, 'projects I contributed to'],
            [somma(repo.map(r => r.stargazerCount)), 'stars received'],
            [io.pullRequests.totalCount, 'pull requests'],
            [io.issues.totalCount, 'issues']
        ].filter(([n]) => n > 0),
        privati: repo.filter(r => r.isPrivate).map(r => r.name)
    };
}

// ---------- disegno ----------
const TEMI = {
    dark: {
        cielo: '#0a1020', titolo: '#f0f4ff', testo: '#a9b6d6', nucleo: '#dfe7ff', polvere: '#aebde6', foglio: '#f0f6fc', foglio2: '#9198a1',
        colori: {Rust: '#f0a06a', Java: '#8badf5', C: '#f4f6ff', TypeScript: '#74d3c4', 'C#': '#c3a5f5'},
        altri: ['#f2cf6b', '#f08fb0', '#9fd87a', '#7fd0f0', '#c9ced9']
    },
    light: {
        cielo: '#f5f7fb', titolo: '#141a2b', testo: '#56627c', nucleo: '#8ea5e0', polvere: '#8391b3', foglio: '#1f2328', foglio2: '#59636e',
        colori: {Rust: '#bd5a1f', Java: '#3c69cc', C: '#2f394f', TypeScript: '#18806f', 'C#': '#7d4fc6'},
        altri: ['#8f6a00', '#b83a68', '#3f7d1f', '#1b7799', '#626b7a']
    }
};
const f = n => String(+n.toFixed(1));
const xml = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CARATTERE = `text{font-family:"Palatino Linotype",Palatino,"Book Antiqua","URW Palladio L",Georgia,serif}`;

// Pila di stelle per colonna, dal basso. Il passo si stringe se una colonna diventa troppo alta.
function colonne(stelle, indice, {x0, passo, perRiga, dx, base, alto}) {
    const n = new Map();
    const posti = stelle.map(s => {
        const c = indice(s), k = n.get(c) ?? 0;
        n.set(c, k + 1);
        return [c, k];
    });
    const dy = Math.min(dx, alto / Math.ceil(Math.max(...n.values()) / perRiga));
    return posti.map(([c, k]) => [x0 + c * passo + (k % perRiga) * dx, base - Math.floor(k / perRiga) * dy]);
}

// Un gruppo a girasole per linguaggio: l'area cresce con i commit.
function girasoli(stelle, lingue, {x0, largo, y, passo, corpo}) {
    const n = conta(stelle, s => s.lingua);
    const celle = p => lingue.map(l => Math.max(2 * p * Math.sqrt(n.get(l) ?? 0), l.length * corpo * 0.56) + 12);
    let p = passo;
    while (p > 1 && somma(celle(p)) > largo) p -= 0.1;
    const larghezze = celle(p), aria = (largo - somma(larghezze)) / lingue.length;
    let x = x0;
    const centri = new Map(lingue.map((l, i) => {
        const w = larghezze[i] + aria;
        x += w;
        return [l, x - w / 2];
    }));
    const k = new Map();
    const posti = stelle.map(s => {
        const i = k.get(s.lingua) ?? 0;
        k.set(s.lingua, i + 1);
        const r = p * Math.sqrt(i + 0.4), a = i * 2.39996;
        return [centri.get(s.lingua) + r * Math.cos(a), y + r * Math.sin(a)];
    });
    return {posti, centri};
}

function prepara({commit, repoPerLingua}) {
    const classifica = [...conta(commit, c => c.lingua)].sort((a, b) => b[1] - a[1]).map(([l]) => l);
    const prime = new Set(classifica.length > MAX_LINGUAGGI ? classifica.filter(l => l !== 'Other').slice(0, MAX_LINGUAGGI - 1) : classifica);
    const nome = l => (prime.has(l) ? l : 'Other');
    const tutti = commit.map(c => ({...c, lingua: nome(c.lingua)}));
    const totali = conta(tutti, c => c.lingua);
    const repo = new Map();
    for (const [l, n] of repoPerLingua) repo.set(nome(l), (repo.get(nome(l)) ?? 0) + n);

    // Ultimi 12 mesi, più una colonna per tutto quello che viene prima.
    const oggi = new Date();
    const mesi = Array.from({length: 12}, (_, i) => new Date(Date.UTC(oggi.getUTCFullYear(), oggi.getUTCMonth() - 11 + i, 1)));
    const chiavi = mesi.map(m => m.toISOString().slice(0, 7));
    // shortcut: oltre MAX_STELLE una stella vale più commit, così l'immagine resta leggera
    const peso = Math.ceil(tutti.length / MAX_STELLE);
    return {
        stelle: tutti.filter((_, i) => i % peso === 0).map(c => ({...c, posto: chiavi.indexOf(c.mese) + 1})),
        peso,
        lingue: [...totali.keys()].sort((a, b) => totali.get(b) - totali.get(a)),
        totali,
        repo,
        ore: conta(tutti, c => c.ora),
        mesi: mesi.map(m => m.toLocaleString('en', {month: 'short', timeZone: 'UTC'})),
        nelMese: tutti.filter(c => c.mese === chiavi[11]).length,
        meseOra: mesi[11].toLocaleString('en', {month: 'long', timeZone: 'UTC'})
    };
}

const oraInglese = o => `${o % 12 || 12} ${o < 12 ? 'am' : 'pm'}`;
const plurale = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
const coloriDi = (t, lingue) => {
    const liberi = [...t.altri];
    return new Map(lingue.map(l => [l, t.colori[l] ?? liberi.shift()]));
};
const orePiene = d => [...d.ore].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([o]) => o).sort((a, b) => a - b).map(oraInglese).join(' and ');
const unaStella = d => (d.peso === 1 ? 'one of my commits' : `${d.peso} of my commits`);
// Nucleo pieno e alone in un solo cerchio: metà degli elementi da animare.
const sfumature = (col, prefisso) =>
    [...col.values()].map((c, i) => `<radialGradient id="${prefisso}${i}"><stop offset=".34" stop-color="${c}"/><stop offset=".42" stop-color="${c}" stop-opacity=".3"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');

function galassia(d, t) {
    const W = 900, H = 400, CX = 652, CY = 200, R = 178;
    let seme = 20051; // seme fisso: la polvere è uguale a ogni aggiornamento
    const rnd = () => {
        seme = (seme + 0x6d2b79f5) | 0;
        let x = Math.imul(seme ^ (seme >>> 15), 1 | seme);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const braccio = (q, lato) => {
        const r = 10 * Math.exp(q * Math.log((R * 0.95) / 10)), a = q * 2 * Math.PI * 1.8 + lato * Math.PI;
        return [r * Math.cos(a), r * Math.sin(a), r];
    };
    const punti = (n, posto) => Array.from({length: n}, (_, i) => posto(i)).filter(([x, y]) => Math.hypot(x, y) < R + 8).map(([x, y]) => `M${f(x)},${f(y)}h0`).join('');
    const lungoBraccio = largo => i => {
        const [x, y, r] = braccio(rnd() ** 0.55, i % 2), s = 1.5 + r * largo;
        return [x + gauss() * s, y + gauss() * s];
    };
    const fine = punti(1400, lungoBraccio(0.045)) + punti(150, () => [gauss() * 13, gauss() * 13]) + punti(110, () => {
        const r = R * Math.sqrt(rnd()), a = rnd() * 7;
        return [r * Math.cos(a), r * Math.sin(a)];
    });
    const grossa = punti(260, lungoBraccio(0.04));
    const fondo = [0.9, 1.2, 1.6].map((w, i) => `<path class="brilla" style="animation-delay:${-i * 1.5}s" stroke-width="${w}" d="${Array.from({length: 30}, () => `M${f(rnd() * W)},${f(rnd() * H)}h0`).join('')}"/>`).join('');

    const col = coloriDi(t, d.lingue), base = 320, corpo = 17;
    const ore = colonne(d.stelle, s => s.ora, {x0: 350, passo: 22, perRiga: 1, dx: 7.2, base, alto: 270});
    const mesi = colonne(d.stelle, s => s.posto, {x0: 336, passo: 41, perRiga: 5, dx: 6.6, base, alto: 270});
    const {posti: lingue, centri} = girasoli(d.stelle, d.lingue, {x0: 336, largo: 530, y: 178, passo: 6.4, corpo});
    for (const [x, y] of [...ore, ...mesi, ...lingue])
        if (!(x > 325 && x < W - 8 && y > 20 && y < H - 20)) throw new Error('Una stella finisce fuori dalla galassia');
    const rel = ([x, y]) => `${f(x - CX)}px,${f(y - CY)}px`;
    const stelle = d.stelle.map((s, i) => {
        const [x, y, r] = braccio(0.08 + (0.92 * (i + 0.5)) / d.stelle.length, i % 2), g = 2 + r * 0.045;
        return `<circle r="7" fill="url(#s${d.lingue.indexOf(s.lingua)})" style="--g:${f(x + gauss() * g)}px,${f(y + gauss() * g)}px;--o:${rel(ore[i])};--l:${rel(lingue[i])};--m:${rel(mesi[i])};animation-delay:${(rnd() * 0.9).toFixed(2)}s"/>`;
    }).join('');

    const scena = (n, titolo, sotto, extra = '') => `<g class="scena s${n}">${titolo}<text x="44" y="232" class="sotto">${sotto}</text>${extra}</g>`;
    const titolo = s => `<text x="44" y="197" class="titolo">${s}</text>`;
    const etichetta = (x, y, s, c = '') => `<text x="${f(x)}" y="${y}" text-anchor="middle" class="asse"${c}>${xml(s)}</text>`;
    const lettere = JSON.parse(readFileSync(new URL('ciao.json', import.meta.url), 'utf8'));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ciao! I'm Paolo. A galaxy where every bright star is ${unaStella(d)}">
<style>
${CARATTERE}
.titolo{font-size:38px;fill:${t.titolo}}.sotto{font-size:19px;fill:${t.testo}}.asse{font-size:${corpo}px;fill:${t.testo}}
circle[style]{transform:translate(var(--g))}
.scena{opacity:0}.s1{opacity:1}
@media (prefers-reduced-motion:no-preference){
circle[style]{animation:volo 30s cubic-bezier(.6,0,.2,1) infinite both}
.gira{animation:gira 30s linear infinite}
.polvere{animation:polvere 30s linear infinite}
.nasce{animation:nasce 2.6s cubic-bezier(.15,.7,.2,1) backwards}
.lettera{animation:lettera .9s ease-out backwards}
.brilla{animation:brilla 4.5s ease-in-out infinite}
.s1{animation:s1 30s linear infinite}.s2{animation:s2 30s linear infinite}.s3{animation:s3 30s linear infinite}.s4{animation:s4 30s linear infinite}
}
@keyframes volo{0%,21%{transform:translate(var(--g))}27%,46%{transform:translate(var(--o))}52%,71%{transform:translate(var(--l))}77%,94%{transform:translate(var(--m))}100%{transform:translate(var(--g))}}
@keyframes gira{0%{transform:rotate(55deg)}22%,94%{transform:none}100%{transform:rotate(55deg)}}
@keyframes polvere{0%,20%{opacity:1}25%,94%{opacity:0}100%{opacity:1}}
@keyframes nasce{from{transform:rotate(110deg) scale(2.2);opacity:0}}
@keyframes lettera{from{transform:translateY(8px);opacity:0}}
@keyframes brilla{50%{opacity:.2}}
@keyframes s1{0%,20%{opacity:1}23%,97%{opacity:0}100%{opacity:1}}
@keyframes s2{0%,25%{opacity:0}28%,45%{opacity:1}48%,100%{opacity:0}}
@keyframes s3{0%,50%{opacity:0}53%,70%{opacity:1}73%,100%{opacity:0}}
@keyframes s4{0%,75%{opacity:0}78%,93%{opacity:1}96%,100%{opacity:0}}
</style>
<defs>${sfumature(col, 's')}<radialGradient id="n"><stop stop-color="${t.nucleo}" stop-opacity=".95"/><stop offset=".12" stop-color="${t.nucleo}" stop-opacity=".45"/><stop offset=".45" stop-color="${t.nucleo}" stop-opacity=".12"/><stop offset="1" stop-color="${t.nucleo}" stop-opacity="0"/></radialGradient><clipPath id="b"><rect width="${W}" height="${H}" rx="8"/></clipPath></defs>
<g clip-path="url(#b)"><rect width="${W}" height="${H}" fill="${t.cielo}"/>
<g stroke="${t.polvere}" stroke-linecap="round" stroke-opacity=".6">${fondo}</g>
<g transform="translate(${CX} ${CY})"><g class="nasce"><g class="gira">
<g class="polvere"><circle r="125" fill="url(#n)"/><g stroke="${t.polvere}" stroke-linecap="round"><path d="${fine}" stroke-width="1.3" stroke-opacity=".85"/><path d="${grossa}" stroke-width="2.2" stroke-opacity=".6"/></g></g>
${stelle}
</g></g></g>
${scena(1, `<g transform="translate(44 197)" fill="${t.titolo}">${lettere.map((l, i) => `<path class="lettera" style="animation-delay:${(0.4 + i * 0.08).toFixed(2)}s" d="${l}"/>`).join('')}</g>`, `Every bright star is ${unaStella(d)}`)}
${scena(2, titolo('When I code'), `Mostly at ${orePiene(d)}`, [0, 6, 12, 18, 23].map(o => etichetta(350 + o * 22, base + 32, o)).join(''))}
${scena(3, titolo('What I code in'), `Mostly ${xml(d.lingue.slice(0, 2).join(' and '))}`, d.lingue.map(l => etichetta(centri.get(l), base - 20, l, ` style="fill:${col.get(l)}"`) + etichetta(centri.get(l), base + 2, d.totali.get(l))).join(''))}
${scena(4, titolo('My last year'), `${plurale(d.nelMese, 'commit')} this ${d.meseOra}`, etichetta(349, base + 32, 'before') + [0, 3, 6, 9, 11].map(i => etichetta(349 + (i + 1) * 41, base + 32, d.mesi[i])).join(''))}
</g></svg>
`;
}

// I grafici fermi stanno direttamente sulla pagina, senza riquadro.
function foglio(t, titolo, sotto, descrizione, corpo, extra = '') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="258" viewBox="0 0 418 270" role="img" aria-label="${xml(descrizione)}">
<style>${CARATTERE}.t{font-size:24px;fill:${t.foglio}}.p{font-size:15px;fill:${t.foglio2}}.n{font-size:24px;fill:${t.foglio}}</style>${extra}
<text x="8" y="28" class="t">${xml(titolo)}</text><text x="8" y="50" class="p">${xml(sotto)}</text>
${corpo}
</svg>
`;
}

function grafici(d, dati, t) {
    const col = coloriDi(t, d.lingue), defs = `<defs>${sfumature(col, 's')}</defs>`;
    const stelle = posti => posti.map(([x, y], i) => {
        if (!(x > 2 && x < 416 && y > 54 && y < 250)) throw new Error('Una stella finisce fuori dal grafico');
        return `<circle cx="${f(x)}" cy="${f(y)}" r="5" fill="url(#s${d.lingue.indexOf(d.stelle[i].lingua)})"/>`;
    }).join('');
    const p = (x, y, s, c = '') => `<text x="${f(x)}" y="${y}" text-anchor="middle" class="p"${c}>${xml(s)}</text>`;
    const base = 236;
    const ore = colonne(d.stelle, s => s.ora, {x0: 14, passo: 17, perRiga: 1, dx: 5.2, base, alto: 174});
    const mesi = colonne(d.stelle, s => s.posto, {x0: 14, passo: 31, perRiga: 5, dx: 5, base, alto: 174});
    const {posti, centri} = girasoli(d.stelle, d.lingue, {x0: 4, largo: 410, y: 132, passo: 5, corpo: 15});
    const lingueTesto = d.lingue.map(l => `${l} ${plurale(d.totali.get(l), 'commit')} in ${plurale(d.repo.get(l) ?? 0, 'repo')}`);
    return {
        ore: foglio(t, 'When I code', `Mostly at ${orePiene(d)}, Italian time`, `Commits by hour. Busiest at ${orePiene(d)}`,
            stelle(ore) + [0, 6, 12, 18, 23].map(o => p(14 + o * 17, 262, o)).join(''), defs),
        linguaggi: foglio(t, 'What I code in', 'Commits, and how many repositories they are in', lingueTesto.join(', '),
            stelle(posti) + d.lingue.map(l => p(centri.get(l), 214, l, ` style="fill:${col.get(l)}"`) + p(centri.get(l), 234, d.totali.get(l)) + p(centri.get(l), 254, plurale(d.repo.get(l) ?? 0, 'repo'))).join(''), defs),
        mesi: foglio(t, 'My last year', `${plurale(d.nelMese, 'commit')} this ${d.meseOra}`, `Commits by month. ${d.nelMese} in ${d.meseOra}`,
            stelle(mesi) + p(26, 262, 'before') + [2, 5, 8, 11].map(i => p(24 + (i + 1) * 31, 262, d.mesi[i])).join(''), defs),
        numeri: foglio(t, 'My GitHub so far', 'Private work included', dati.numeri.map(([n, s]) => `${n} ${s}`).join(', '),
            dati.numeri.map(([n, s], i) => {
                const y = 92 + i * Math.min(34, 170 / dati.numeri.length);
                return `<text x="66" y="${f(y)}" text-anchor="end" class="n">${n}</text><text x="80" y="${f(y)}" class="p" style="font-size:17px">${s}</text>`;
            }).join(''))
    };
}

try {
    const uscita = process.argv[2];
    if (!uscita) throw new Error('Manca la cartella di uscita');
    const dati = await leggi();
    const d = prepara(dati);
    const file = Object.entries(TEMI).flatMap(([nome, t]) =>
        Object.entries({galassia: galassia(d, t), ...grafici(d, dati, t)}).map(([k, svg]) => [`${k}-${nome}.svg`, svg])
    );
    // Le immagini sono pubbliche: nessun nome di repo privata deve finirci dentro.
    for (const [nome, svg] of file)
        if (dati.privati.some(r => svg.includes(r))) throw new Error(`Nome di repo privata in ${nome}: non scrivo nulla`);
    mkdirSync(uscita, {recursive: true});
    file.forEach(([nome, svg]) => writeFileSync(`${uscita}/${nome}`, svg));
    console.log(`${file.length} immagini, ${d.stelle.length} stelle, linguaggi:`, Object.fromEntries(d.totali), 'numeri:', dati.numeri.map(n => n.join(' ')).join(', '));
} catch (e) {
    console.error(e.message);
    process.exit(1);
}
