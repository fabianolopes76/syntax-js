---
title: Aqui
nextjs:
  metadata:
    title: Aqui
    description: Descrição fica aqui.
---

{% video_file src="/videos/13129933_3840_2160_30fps.mp4" /%}

Aqui está o script automatizado para facilitar sua vida. Ele faz todas as verificações e instalações necessárias de uma só vez.

# Guia de Configuração: Servidor Laravel (Docker/WSL2) em Rede Local

Este documento descreve como configurar um notebook com Windows 11, WSL2 e Docker para servir uma aplicação Laravel aos usuários da rede local através de um roteador Linksys EA7300.

## 1. Configuração da Rede (Roteador)

Para evitar que o IP do servidor mude, foi feita a reserva de IP no roteador Linksys.

- **IP Reservado:** `192.168.1.124`
- **Procedimento:** No painel do Linksys, em **Conectividade > Rede Local > Reservas DHCP**, associamos o endereço MAC do notebook ao IP desejado.

## 2. Ponte de Rede (Windows Host para WSL2)

O WSL2 roda em uma rede isolada. Para que o IP externo (`192.168.1.124`) redirecione o tráfego para o Docker, é necessário criar um **Proxy de Porta** no Windows.

### Comando de Redirecionamento (PowerShell Admin):

```powershell
C:\Windows\System32\netsh.exe interface portproxy add v4tov4 listenaddress=192.168.1.124 listenport=80 connectaddress=127.0.0.1 connectport=80

```

### Liberação de Firewall (PowerShell Admin):

```powershell
New-NetFirewallRule -DisplayName "Laravel Network Access" -Direction Inbound -LocalPort 80 -Protocol TCP -Action Allow

```

---

## 3. Configuração do Servidor Nginx (ACL)

O controle de acesso é feito diretamente no Nginx para garantir que apenas a rede interna acesse a aplicação.

**Arquivo:** `nginx.conf`

```nginx
server {
    listen 80;
    root /var/www/public;
    index index.php index.html;

    # ACL - Controle de Acesso
    allow 192.168.1.0/24;  # Dispositivos na rede Linksys
    allow 127.0.0.1;       # Loopback do Windows (necessário para o portproxy)
    allow 172.16.0.0/12;   # Rede interna do Docker/WSL
    deny all;              # Bloqueia o restante

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        fastcgi_pass laravel.app:9000; # Nome do serviço no docker-compose
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
    }
}

```

---

## 4. Ajustes no Laravel (.env)

Para que o Laravel gere URLs corretamente para os usuários da rede:

```env
APP_URL=http://192.168.1.124
VITE_REVERB_HOST="192.168.1.124"

```

---

## 5. Troubleshooting (Resolução de Problemas)

| Problema                         | Solução                                                                          |
| -------------------------------- | -------------------------------------------------------------------------------- |
| **IP do Notebook mudou**         | Atualize o `listenaddress` no comando `netsh`.                                   |
| **Site não carrega no celular**  | Verifique se o **AP Isolation** está desativado no roteador Linksys.             |
| **Comando netsh não encontrado** | Use o caminho completo: `C:\Windows\System32\netsh.exe`.                         |
| **Erro Forbidden 403**           | Verifique se o IP do celular está dentro da faixa permitida no `allow` do Nginx. |

---

**Gostaria que eu gerasse também um script `.bat` para automatizar a reconfiguração desses comandos caso você precise formatar o notebook ou trocar o IP no futuro?**
