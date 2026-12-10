# whiteprints.pt — site novo + admin

Site estático (sem servidor): fica alojado de graça no GitHub Pages e usa o **mesmo Supabase da app** para três coisas — os textos que mudam no admin, as fotografias dos trabalhos e os pedidos de orçamento do formulário.

| Pasta / ficheiro | O que é |
|---|---|
| `index.html`, `css/`, `js/` | O site (página única com 01 Serviços, 02 Trabalhos, 03 Pedido de orçamento) |
| `admin/` | O painel em **www.whiteprints.pt/admin** (email + palavra-passe) |
| `assets/` | Logótipo, ícone, imagem de partilha |
| `vendor/` | Biblioteca do Supabase usada pelo admin (vai com o site — não depende de servidores externos) |
| `servicos/`, `portfolio/`, `orcamento/`, `sobre-nos/`, `inicio/`, `loja/`, `cart/` | Redirecionam os endereços antigos do Squarespace para a secção certa (não se perde o que o Google já conhece) |
| `sitemap.xml`, `robots.txt`, `404.html`, `.nojekyll` | SEO e GitHub Pages — não apagar |
| `supabase_site.sql` | Cria as tabelas e o espaço de imagens no Supabase |

Faça os passos por ordem. Conte com cerca de 30–40 minutos, mais o tempo de propagação do DNS.

---

## 1 — Supabase (5 min)

1. Abra o **mesmo projeto** da app em supabase.com → **SQL Editor → New query**.
2. Cole todo o conteúdo de `supabase_site.sql` e carregue **Run**. Deve aparecer «Success». (É seguro repetir.)
3. Confirme que em **Authentication → Sign In / Providers** continua desligado «Allow new users to sign up». É isso que garante que só as vossas duas contas conseguem mexer no site.

## 2 — Ligar o site ao Supabase (2 min)

Abra `js/config.js` e cole os **mesmos dois valores** que estão no `config.js` da app:

```js
window.WP_CONFIG = {
  supabaseUrl: 'https://xxxx.supabase.co',
  supabaseAnonKey: 'a chave anon / publishable'
};
```

Em alternativa, pode copiar o `config.js` da app e colá-lo por cima deste — o site também o reconhece.

⚠️ Nunca a chave `service_role` / secret.

## 3 — GitHub Pages (10 min)

1. github.com → **New repository** → nome `whiteprints-site` → **Public** → Create.
2. **uploading an existing file** → arraste **todo o conteúdo desta pasta** (incluindo `.nojekyll`; se o Mac o esconder, use ⌘⇧. no Finder para o ver). **Commit changes**.
3. **Settings → Pages** → Source: *Deploy from a branch* → branch `main`, pasta `/ (root)` → **Save**.

O site fica a funcionar em `https://O-SEU-UTILIZADOR.github.io/whiteprints-site/` (e o admin em `…/whiteprints-site/admin/`). Podem usá-lo e testá-lo aí o tempo que quiserem — o whiteprints.pt continua no Squarespace até ao passo 4. (O Google não indexa este endereço de teste como site duplicado: a página indica que o endereço oficial é www.whiteprints.pt.)

## 4 — Mudar o domínio do Squarespace para o GitHub (10 min + propagação) — só quando decidirem

1. No GitHub: **Settings → Pages → Custom domain** → escreva `www.whiteprints.pt` → **Save**. (O GitHub cria sozinho um ficheiro `CNAME` no repositório — não o apaguem depois.)
2. onde estiver a gestão do DNS de whiteprints.pt (provavelmente **Squarespace → Domains → whiteprints.pt → DNS**):

**Apague só** os registos que apontam o site para o Squarespace (os `A` de `@` e o `CNAME` de `www` do Squarespace) e **crie**:

| Tipo | Nome | Valor |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | O-SEU-UTILIZADOR.github.io |

🚫 **Não mexa** nos registos `MX` nem nos `TXT` de email — são eles que fazem funcionar o **info@whiteprints.pt**. Também não mexa no `app` (app.whiteprints.pt) nem nos registos do Resend.

Depois de 15 min a algumas horas, volte a **Settings → Pages**: quando o GitHub disser que o DNS está correto, ative **Enforce HTTPS**. `whiteprints.pt` (sem www) passa automaticamente para `https://www.whiteprints.pt` — igual ao que o Google já conhece.

**Squarespace:** só cancele o plano do *site* depois de confirmar que o novo está no ar. Se o domínio estiver registado lá, o domínio continua a ser vosso e renova à parte — não o transfira a correr.

## 5 — SEO: não perder o lugar no Google

O que já vem feito no código:
- Mesmo endereço (`https://www.whiteprints.pt/`) e os endereços antigos (`/servicos`, `/portfolio`, `/orcamento`, `/sobre-nos`, `/inicio`, `/loja`) redirecionam para a secção certa.
- Título e descrição com «Armação de Pêra», «Silves» e «Algarve»; textos dos serviços no HTML (o Google lê-os mesmo com as áreas fechadas).
- Dados estruturados de empresa local (nome, telefone, email, horário, zonas servidas), sitemap, robots, imagem de partilha, site rápido e adaptado a telemóvel.

O que têm de fazer (uma vez):
1. **Google Search Console** (search.google.com/search-console) → adicionar a propriedade de domínio `whiteprints.pt` (pede um registo `TXT` no DNS). Depois: **Sitemaps** → enviar `sitemap.xml`; **Inspeção de URL** → `https://www.whiteprints.pt/` → «Pedir indexação».
2. **Perfil da empresa no Google** (Google Business Profile): confirmar que o site é `https://www.whiteprints.pt`, que o telefone e o horário são iguais aos do site e acrescentar fotos. Nas pesquisas locais («gráfica Armação de Pêra»), isto pesa mais do que o próprio site.
3. No admin → **SEO e Google**: preencher a **morada** e o **código postal** (ajuda nas pesquisas locais).
4. Pedir avaliações no Google aos clientes depois de cada trabalho entregue.

É normal haver pequenas oscilações nas posições nas primeiras 1–3 semanas depois da mudança.

## 6 — Usar o admin

**www.whiteprints.pt/admin** → email e palavra-passe da app (André ou Marina).

- **Trabalhos** — *+ Adicionar trabalhos* (ou arrastar fotos): escolhem várias de uma vez; o tamanho é reduzido sozinho. Depois escrevem título e descrição curta. ↑ ↓ mudam a ordem; «visível» esconde sem apagar; «Trocar imagem»; «Apagar» (pede confirmação). Enquanto não houver nenhum trabalho, o site mostra os seis exemplos do design.
- **Textos do site** — todos os textos do site (menu, abertura e palavras animadas, estúdio, áreas, pedido, contactos). Os campos alterados ficam com contorno bege; «Guardar» publica.
- **SEO e Google** — título e descrição que aparecem no Google (com pré-visualização), imagem de partilha, morada e zonas.
- **Pedidos antigos** — só os pedidos feitos antes da ligação à app.

### Pedidos de orçamento do site

O site só pede **nome e email**. Ao carregar em **«Receber formulário»** acontece o mesmo que carregar em «Novo pedido» na app:

1. o cliente é encontrado pelo email (ou criado como *lead*, origem «formulário»);
2. é criado o trabalho **«Pedido recebido»** com link, com a nota «Pedido feito no site whiteprints.pt.»;
3. o cliente recebe **automaticamente** o email «O seu pedido — whiteprints» com o link `pedido.html` para preencher (o mesmo texto que a app usa);
4. aparece no sino «Novo contacto do site»; quando o cliente preencher, chega o aviso normal «Novo pedido» (sino + email para info@).

Se a mesma pessoa pedir outra vez nas 24 h seguintes sem ter preenchido, recebe de novo o mesmo link (não se cria outro trabalho).
Precisa do email automático da app configurado (Resend); se não estiver, o sino avisa para enviarem o link a partir do trabalho.

Nota: os textos alterados no admin entram no site assim que a página abre (o Google também os lê). Os textos originais ficam escritos no próprio código como base — se mudarem algo importante para o SEO (título, descrição, nomes das áreas), digam e atualizo também o código.

## 7 — Atualizar o site no futuro

GitHub → repositório → **Add file → Upload files** → arrastar por cima os ficheiros novos → **Commit**. Nunca apague `CNAME` (depois do passo 4) nem `js/config.js`.

## Se algo correr mal

| Sintoma | O que fazer |
|---|---|
| Admin diz «Falta ligar o site ao Supabase» | `js/config.js` vazio ou mal colado. |
| Admin: «Email ou palavra-passe incorretos» | Use as contas da app; confirme em Supabase → Authentication → Users. |
| Erro ao guardar/enviar imagens no admin | O `supabase_site.sql` não foi corrido (ou deu erro) — corra-o outra vez. |
| O site deixou de mostrar os textos/trabalhos do admin (mas o admin guarda) | Desde 10/12/2026 o site vive no esquema `site` da base de dados e o `supabase_setup.sql` da app já não lhe mexe. Se voltar a acontecer: confirmem que `site` está em Integrations → Data API → Settings → «Exposed schemas» e corram outra vez o `supabase_site.sql` (é seguro repetir). |
| Formulário diz «Não foi possível enviar» | Corram outra vez o `supabase_site.sql` e confirmem o esquema `site` nas «Exposed schemas». |
| GitHub Pages diz «DNS check unsuccessful» | Espere; confirme os 4 registos `A` e o `CNAME` de `www`. |
| O email info@ deixou de funcionar | Foram apagados registos `MX`/`TXT` — reponha-os como estavam. |


## Base de dados: o esquema «site» (desde 10/12/2026)

As tabelas do site (`site_textos`, `site_trabalhos`, `site_pedidos`) e a função `wp_site_request` estão no esquema **`site`**, e não no `public`.
O `supabase_setup.sql` da app retira todas as permissões públicas do esquema `public` — por isso o site foi separado.
**Não é preciso pôr nada do site no SQL da app.** O site só precisa de:
1. ter corrido o `supabase_site.sql` (seguro de repetir);
2. `site` na lista «Exposed schemas» do Supabase (Integrations → Data API → Settings).
