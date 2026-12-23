<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/main/assets/intro-dark.svg">
  <img alt="Ciao! I'm Paolo" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/main/assets/intro-light.svg" width="100%">
</picture>

<details open name="lang"><summary><b>English</b></summary>

## 📖 About me

Computer science student working towards a bachelor's degree. I focus on operating systems, low-level programming and network infrastructure.

```c
#include <stdio.h>

typedef struct {
    const char *name, *from, *studies;
    const char *languages[4], *web[7], *systems[5];
} Person;

int main(void) {
    const Person paolo = {
        .name      = "Paolo",
        .from      = "Italy",
        .studies   = "computer science",
        .languages = { "C", "Java", "JavaScript", "Rust" },
        .web       = { "Java Servlets", "JSP", "Maven", "MySQL",
                       "HTML", "CSS", "Bootstrap" },
        .systems   = { "Proxmox", "Docker", "Linux", "VPN",
                       "private DNS" },
    };

    printf("Hi, I'm %s. I think in %s.\n", paolo.name, paolo.languages[0]);
    puts("Server down? It was the DNS.");
    return 0;
}
```

## 🔨 What I'm up to

- 🎬 Building [**Pellicola**](https://github.com/itsbaolo/pellicola), a Windows app in Rust for watching films from a Jellyfin server
- ⚙️ Digging into how operating systems and networks work on the inside
- 🤖 Exploring agentic programming: multi-agent architectures and structured workflows

## 🖥️ My homelab

A Proxmox server I set up and run at home, where I practise self-hosting, container isolation and home network security. What's on it:

- **Virtualization:** Proxmox VE, LXC containers, virtual machines, Docker
- **Networking:** private DNS, reverse proxy with Nginx Proxy Manager, remote access over VPN with Tailscale
- **Monitoring:** Uptime Kuma for the services, MySpeed for the connection, WatchYourLAN for the devices on the network
- **Self-hosted services:** Home Assistant for home automation, Jellyfin for media, Homepage as the dashboard

</details>

<details name="lang"><summary><b>Italiano</b></summary>

## 📖 Chi sono

Studente della triennale di informatica. Mi concentro su sistemi operativi, programmazione a basso livello e infrastruttura di rete.

```c
#include <stdio.h>

typedef struct {
    const char *nome, *paese, *studia;
    const char *linguaggi[4], *web[7], *sistemi[5];
} Persona;

int main(void) {
    const Persona paolo = {
        .nome      = "Paolo",
        .paese     = "Italia",
        .studia    = "informatica",
        .linguaggi = { "C", "Java", "JavaScript", "Rust" },
        .web       = { "Java Servlets", "JSP", "Maven", "MySQL",
                       "HTML", "CSS", "Bootstrap" },
        .sistemi   = { "Proxmox", "Docker", "Linux", "VPN",
                       "DNS privato" },
    };

    printf("Ciao, sono %s. Penso in %s.\n", paolo.nome, paolo.linguaggi[0]);
    puts("Server offline? Era il DNS.");
    return 0;
}
```

## 🔨 Cosa sto facendo

- 🎬 Sviluppo [**Pellicola**](https://github.com/itsbaolo/pellicola), un'app per Windows in Rust per guardare i film di un server Jellyfin
- ⚙️ Approfondisco come funzionano dentro i sistemi operativi e le reti
- 🤖 Esploro la programmazione agentica: architetture multi-agente e workflow strutturati

## 🖥️ Il mio homelab

Un server Proxmox che ho messo su e gestisco a casa, dove faccio pratica con self-hosting, isolamento dei container e sicurezza della rete domestica. Cosa c'è sopra:

- **Virtualizzazione:** Proxmox VE, container LXC, macchine virtuali, Docker
- **Rete:** DNS privato, reverse proxy con Nginx Proxy Manager, accesso remoto in VPN con Tailscale
- **Monitoraggio:** Uptime Kuma per i servizi, MySpeed per la connessione, WatchYourLAN per i dispositivi in rete
- **Servizi self-hosted:** Home Assistant per la domotica, Jellyfin per film e serie, Homepage come pannello

</details>

## 📊 GitHub stats

<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/profile-dark.svg"><img alt="Contributions in the last year" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/profile-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/repos-dark.svg"><img alt="Top languages by repo" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/repos-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/commits-dark.svg"><img alt="Top languages by commit" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/commits-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/stats-dark.svg"><img alt="Stats: stars, commits, pull requests and issues" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/stats-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/hours-dark.svg"><img alt="Commits per hour of the day" src="https://raw.githubusercontent.com/itsbaolo/itsbaolo/schede/hours-light.svg"></picture>
