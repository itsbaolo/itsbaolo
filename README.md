<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/main/assets/intro-dark.svg">
  <img alt="Ciao! I'm Paolo" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/main/assets/intro-light.svg" width="100%">
</picture>

<details open name="lang"><summary><b>English</b></summary>

## 📖 About me

```c
#include <stdio.h>

typedef struct {
    const char *name, *from, *studies;
    const char *languages[8], *homelab[4];
} Person;

int main(void) {
    const Person paolo = {
        .name      = "Paolo",
        .from      = "Italy",
        .studies   = "computer science",
        .languages = { "C", "Java", "JavaScript", "Rust",
                       "SQL", "HTML", "CSS", "Bootstrap" },
        .homelab   = { "Proxmox", "private DNS", "too many services" },
    };

    printf("Hi, I'm %s. I think in %s.\n", paolo.name, paolo.languages[0]);
    puts("Server down? It was the DNS.");
    return 0;
}
```

## 🔨 What I'm up to

- 🎬 Building [**Pellicola**](https://github.com/itsbaolo/pellicola), a Windows app in Rust for watching films from a Jellyfin server
- 🖥️ Running my own Proxmox server at home, network and private DNS included
- 🎓 Studying computer science at university

</details>

<details name="lang"><summary><b>Italiano</b></summary>

## 📖 Chi sono

```c
#include <stdio.h>

typedef struct {
    const char *nome, *paese, *studia;
    const char *linguaggi[8], *homelab[4];
} Persona;

int main(void) {
    const Persona paolo = {
        .nome      = "Paolo",
        .paese     = "Italia",
        .studia    = "informatica",
        .linguaggi = { "C", "Java", "JavaScript", "Rust",
                       "SQL", "HTML", "CSS", "Bootstrap" },
        .homelab   = { "Proxmox", "DNS privato", "troppi servizi" },
    };

    printf("Ciao, sono %s. Penso in %s.\n", paolo.nome, paolo.linguaggi[0]);
    puts("Server offline? Era il DNS.");
    return 0;
}
```

## 🔨 Cosa sto facendo

- 🎬 Sviluppo [**Pellicola**](https://github.com/itsbaolo/pellicola), un'app per Windows in Rust per guardare i film di un server Jellyfin
- 🖥️ Gestisco il mio server Proxmox a casa, rete e DNS privato compresi
- 🎓 Studio informatica all'università

</details>

## 📊 GitHub stats

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/profile-dark.svg"><img alt="Contributions in the last year" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/profile-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/repos-dark.svg"><img alt="Top languages by repo" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/repos-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/commits-dark.svg"><img alt="Top languages by commit" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/commits-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/stats-dark.svg"><img alt="Stats: stars, commits, pull requests and issues" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/stats-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/hours-dark.svg"><img alt="Commits per hour of the day" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/hours-light.svg"></picture>
