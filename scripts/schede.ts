// Genera le cinque schede contando anche le repo private, con l'accesso già attivo di `gh`: nessun token da salvare.
// Va eseguito dentro github-profile-summary-cards, di cui usa i modelli grafici: vedi .github/workflows/schede.yml
import {execFile} from 'child_process';
import {mkdirSync, writeFileSync} from 'fs';
import {promisify} from 'util';
import {Icon} from '../src/const/icon';
import {resolveTheme} from '../src/const/theme';
import {createDonutChartCard} from '../src/templates/donut-chart-card';
import {createProductiveCard} from '../src/templates/productive-time-card';
import {createDetailCard} from '../src/templates/profile-details-card';
import {createStatsCard} from '../src/templates/stats-card';

const FUSO = 'Europe/Rome';
const TEMI = {light: 'github', dark: 'github_dark'};
const esegui = promisify(execFile);
const gh = async (...args: string[]) => {
    try {
        return (await esegui('gh', ['api', ...args], {maxBuffer: 1 << 26})).stdout;
    } catch (e: any) {
        // I registri di GitHub Actions sono pubblici: l'errore originale conterrebbe il nome della repo.
        throw new Error(`Richiesta a GitHub fallita (${/HTTP \d+/.exec(e.stderr ?? '')?.[0] ?? 'nessun codice'})`);
    }
};
const gql = async (query: string) => JSON.parse(await gh('graphql', '-f', `query=${query}`)).data.viewer;

const main = async () => {
    const uscita = process.argv[2];
    if (!uscita) throw new Error('Manca la cartella di uscita');

    const io = await gql(`{viewer{
        login name location createdAt
        pullRequests{totalCount} issues{totalCount}
        repositoriesContributedTo(includeUserRepositories:true,contributionTypes:[COMMIT,ISSUE,PULL_REQUEST,REPOSITORY]){totalCount}
        repositories(first:100,isFork:false,ownerAffiliations:OWNER){totalCount nodes{name isPrivate isEmpty stargazerCount primaryLanguage{name color}}}
        contributionsCollection{contributionYears contributionCalendar{weeks{contributionDays{date contributionCount}}}}
    }}`);
    const repo: any[] = io.repositories.nodes;
    // shortcut: solo le prime 100 repo, aggiungere la paginazione se si superano
    if (io.repositories.totalCount > repo.length) throw new Error('Più di 100 repo: serve la paginazione');

    if (!repo.some(r => r.isPrivate)) throw new Error('Repo private non visibili: controllare il token');

    const [anni, ...date] = await Promise.all([
        gql(
            `{viewer{${io.contributionsCollection.contributionYears
                .map(
                    (a: number) =>
                        `a${a}:contributionsCollection(from:"${a}-01-01T00:00:00Z",to:"${a}-12-31T23:59:59Z"){contributionCalendar{totalContributions}}`
                )
                .join(' ')}}}`
        ),
        ...repo.map(async r =>
            r.isEmpty
                ? []
                : (
                      await gh(
                          '--paginate',
                          `repos/${io.login}/${r.name}/commits?per_page=100`,
                          '--jq',
                          `.[]|select(.author.login=="${io.login}")|.commit.author.date`
                      )
                  )
                      .split('\n')
                      .filter(Boolean)
                      .map(d => new Date(d))
        )
    ]);

    const somma = (v: number[]) => v.reduce((a, b) => a + b, 0);
    const perLinguaggio = (peso: (i: number) => number) => {
        const m = new Map<string, {name: string; value: number; color: string}>();
        repo.forEach((r, i) => {
            if (!r.primaryLanguage || !peso(i)) return;
            const {name, color} = r.primaryLanguage;
            const voce = m.get(name) ?? {name, value: 0, color: color || '#586e75'};
            voce.value += peso(i);
            m.set(name, voce);
        });
        return [...m.values()].sort((a, b) => b.value - a.value).slice(0, 5);
    };

    const unAnnoFa = new Date();
    unAnnoFa.setUTCFullYear(unAnnoFa.getUTCFullYear() - 1);
    const formato = new Intl.DateTimeFormat('en-GB', {hour: '2-digit', hourCycle: 'h23', timeZone: FUSO});
    const ore = Array(24).fill(0);
    date.flat()
        .filter(d => d >= unAnnoFa)
        .forEach(d => ore[Number(formato.format(d))]++);

    const contribuzioni = somma(Object.values(anni).map((a: any) => a.contributionCalendar.totalContributions));
    const anniIscrizione = new Date(Date.now() - +new Date(io.createdAt)).getUTCFullYear() - 1970;
    const righe = (v: [string, string, string | number][]) =>
        v.map(([icon, name, value], index) => ({index, icon, name, value: String(value)}));
    const dettagli = righe([
        [Icon.GITHUB, 'Contributions', `${contribuzioni} Contributions on GitHub`],
        [Icon.REPOS, 'Repos', `${repo.length} Repos`],
        [Icon.CLOCK, 'JoinedAt', `Joined GitHub ${anniIscrizione} years ago`],
        [Icon.LOCATION, 'Location', io.location]
    ]);
    const statistiche = righe([
        [Icon.STAR, 'Total Stars:', somma(repo.map(r => r.stargazerCount))],
        [Icon.COMMIT, 'Total Commits:', date.flat().length],
        [Icon.PULL_REQUEST, 'Total PRs:', io.pullRequests.totalCount],
        [Icon.ISSUE, 'Total Issues:', io.issues.totalCount],
        [Icon.REPOS, 'Contributed to:', io.repositoriesContributedTo.totalCount]
    ]);
    const giorni = io.contributionsCollection.contributionCalendar.weeks.flatMap((w: any) => w.contributionDays);
    const linguaggiRepo = perLinguaggio(() => 1);
    const linguaggiCommit = perLinguaggio(i => date[i].length);

    const file: [string, string][] = Object.entries(TEMI).flatMap(([nome, id]) => {
        const tema = resolveTheme(id);
        const attivita = giorni.map((g: any) => ({
            contributionCount: g.contributionCount,
            date: new Date(`${g.date}T12:00:00`)
        }));
        return [
            [`profile-${nome}.svg`, createDetailCard(io.name, dettagli, attivita, tema)],
            [`repos-${nome}.svg`, createDonutChartCard('Top Languages by Repo', linguaggiRepo, tema)],
            [`commits-${nome}.svg`, createDonutChartCard('Top Languages by Commit', linguaggiCommit, tema)],
            [`stats-${nome}.svg`, createStatsCard('Stats', statistiche, tema)],
            [`hours-${nome}.svg`, createProductiveCard(ore, tema, 0, FUSO)]
        ] as [string, string][];
    });

    // Le immagini sono pubbliche: nessun nome di repo privata deve finirci dentro.
    for (const [nome, svg] of file)
        for (const r of repo)
            if (r.isPrivate && svg.includes(r.name))
                throw new Error(`Nome di repo privata in ${nome}: non scrivo nulla`);

    mkdirSync(uscita, {recursive: true});
    file.forEach(([nome, svg]) => writeFileSync(`${uscita}/${nome}`, svg));
    console.log(
        JSON.stringify(
            {
                contribuzioni,
                repo: repo.length,
                linguaggiRepo,
                linguaggiCommit,
                statistiche: statistiche.map(s => `${s.name} ${s.value}`),
                ore
            },
            null,
            1
        )
    );
};

main().catch(e => {
    console.error(e.message);
    process.exit(1);
});
