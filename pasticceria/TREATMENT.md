# La Pasticceria di Gràcia: « Il libro di Natale »

Publicité verticale de Noël, 1080×1920, 30 i/s, 25 s, style **Paper Pop-up Book**, castillan avec touches d'italien, sans voix.
Les textes restent entre y = 250 et y = 1550 ; rien d'important dans les 350 px du bas.
Il y a au plus 6 mots par écran ; les cartes et pancartes du décor sont comptées.
Référence `referencia_v2.mp4` : seulement pour le rythme et la structure (motion design plat). Rien de son dessin n'est repris.

## Brief retenu (confirmé par l'utilisateur)
- Les 4 saveurs : Clásico, Pistacho, Chocolate, Avellana, avec un compteur 1/4 → 4/4.
- Luca a donné son accord pour la photo.
- La boutique accepte les commandes : CTA « Encarga el tuyo ».
- Pas de narration : elle est optionnelle et les modèles de voix ne peuvent pas être téléchargés ici.
- Photos du client posées telles quelles, comme des tirages collés dans le livre (bord blanc, coins photo) :
  - `panettone.jpg`
  - `luca_illiano.jpg`
  - `entrada_tienda.jpg` dans un cadre
  - `azulejo_logo.jpg` : le logo, montré sans retouche
- `fachada_azulejo.jpg` sert de référence pour dessiner le carreau et la façade.
- Photo `@infoviajera` : absente du zip, donc non utilisée.
- Pas de neige (Barcelone). Motif : rosace dorée à 8 pétales en papier peint, guirlande d'ampoules chaudes.
- Typo (OFL) :
  - titres : Cormorant Garamond
  - accroche et compteur : Poppins Bold
- Les mots sont imprimés sur des cartons du livre : pancartes suspendues, étiquettes, plaque de rue.

## Le livre et la pièce
- Un livre relié **azul noche #1E2A47**, rosace dorée en dorure sur la couverture, posé sur une table en noyer.
- Pièce réelle : lampe de bureau chaude, service à thé flou au fond.
- Lumière : RoomEnvironment de three.js. L'HDRI n'est pas téléchargeable ici ; l'éclairage chaud vient de la lampe.
- Chaque scène est une double page qui se tourne. La couleur de la planche de fond change à chaque page :
  - nuit pour l'accroche
  - crème à rosaces pour la révélation
  - quatre teintes pour les saveurs
  - crème pour Luca
  - terracotta pour la rue
  - nuit et or pour la fin
- Accents récurrents qui cousent le livre : or `#B8955A` / `#E2C280`, rouge `#CD212A`, ruban tricolore.

## Trois structures candidates
1. **Le calendrier de l'Avent en pop-up** : chaque scène est une case qui s'ouvre. Joli, mais il fait doublon avec le compteur 1/4.
2. **Une même double page tirée encore et encore** : la page des saveurs reste ; à chaque tirette, nouvelle couleur, glaçage, garniture. Encadrée par l'accroche et la rue.
3. **Le livre qu'on feuillette vite** : une page tournée toutes les 2–2,5 s, et le mécanisme change avec chaque page.

**Choix : 3, avec le cœur de 2.**
- Tours de page francs sur les temps, pour le rythme demandé (≤ 2,5 s par plan).
- Les saveurs sont « une tirette tirée quatre fois » : le panettone en papier reste au même endroit, seul le décor change.
- Le compteur est une **réglette à volets** qui bascule 1/4 → 4/4.

## Logline et arc
Un livre de Noël s'ouvre sur un panettone de supermarché qu'on refuse, puis feuillette les quatre panettoni de Luca jusqu'à la porte de la boutique, rue Verdi.
- **Accroche** (0–1,5) : la boîte grise, le tampon NO.
- **Promesse** (1,5–4) : le vrai panettone.
- **Boucle ouverte** (4–14) : 4 saveurs, compteur.
- **Preuve** (14–16,5) : le maître pâtissier.
- **Récompense** (16,5–25) : la rue, l'adresse, la commande.

## Liste des plans
| # | Temps | Page / cadre | Mécanisme | Texte (≤ 6 mots) |
|---|---|---|---|---|
| 1 | 0–1,5 | Page nuit, 3/4 serré. Une boîte grise « PANETTONE » sans marque tombe sur la page. | À 1,0 s, un tampon en carton rouge « NO » s'abat : secousse caméra, bouffée de papier. | « ¿Otra vez panettone del súper? » (pancarte Poppins) |
| 2 | 1,5–4 | Tour de page éclair. Page crème à rosaces dorées. | La photo `panettone.jpg` jaillit en carte pop-up ; confettis dorés en papier ; étiquette suspendue à une ficelle. | « Este año, regala uno de verdad. » puis l'étiquette « Panettone artesanal · Hecho en Gràcia » |
| 3 | 4–6,5 | Page crème `#F7EFE0`. Un panettone en papier se déplie : caissette brune à fleurs dorées, dôme. | Le glaçage (carte) tombe, puis les amandes (confettis). Réglette « 1/4 ». | « 4 sabores · ¿cuál eliges? » puis « Clásico · el de toda la vida » |
| 4 | 6,5–9 | Tour de page. Fond `#DCEAC6`. | Glaçage vert, granillo de pistache. « 2/4 ». | « Pistacho · crema y granillo » |
| 5 | 9–11,5 | Tour de page. Fond chocolat `#3A241C`. Nuit dans le papier ; la lampe réelle reste chaude. | Glaçage chocolat, copeaux. « 3/4 ». | « Chocolate · para los más golosos » |
| 6 | 11,5–14 | Tour de page. Fond `#EED8BA`. | Glaçage caramel, noisettes entières. « 4/4 ». | « Avellana · tostada y crujiente » |
| 7 | 14–16,5 | Tour de page. Page crème. | La photo N&B de Luca se lève comme une porte à charnière ; ruban tricolore. | « Luca Illiano, maestro pastelero » |
| 8 | 16,5–21 | Tour de page, puis grue vers une vue 3/4 de la rue Verdi en pop-up. | Mur terracotta, store rayé, carreau bleu, plaque « Carrer de Verdi » et numéro 58 ; guirlande qui s'allume ; épingle de carte qui tombe au bout d'un fil ; la photo `entrada_tienda.jpg` dans un cadre posé contre la façade. | « Gràcia · Te esperamos aquí. » |
| 9 | 21–25 | Dernière page, nuit à rosaces. | Le carreau-logo (`azulejo_logo.jpg`) se lève en grand ; paillettes dorées ; ruban tricolore ; un bouton doré qui bat. À 23,0 la pancarte bascule (réglette). | « Buon Natale » + bouton « Encarga el tuyo » ; puis « Verdi, 58 · Gràcia » + bouton |

Transitions dans le médium : tours de page (0,35–0,45 s) sur le temps. Aucun fondu.

## Feuille de temps (6/8, noire pointée = 120 → 1 mesure = 1,0 s)
| Temps | Événement |
|---|---|
| 0,0 | La boîte tombe (0,25) |
| 0,3 | Pancarte d'accroche |
| 1,0 | **Coup sourd + cymbale**, tampon NO, secousse |
| 1,5 | **Révélation** : tour de page, coup, cascade de grelots |
| 2,0 | Texte 2 |
| 3,0 | Étiquette |
| 4,0 | Page saveurs : en-tête, panettone qui se déplie |
| 4,5 | Glaçage |
| 5,0 | Garniture |
| 5,3 | Le nom remplace l'en-tête |
| 6,5 · 9,0 · 11,5 | Tours de page. Dans chaque page : déplie +0,1, glaçage +0,5, garniture +1,0, nom +0,2 |
| 14,0 | Luca |
| 16,5 | Rue : pièces de l'arrière vers l'avant |
| 17,5 | Guirlande allumée |
| 18,0 | L'épingle tombe |
| 18,5 | Texte |
| 21,0 | Page finale |
| 21,3 | Carreau-logo |
| 21,8 | « Buon Natale » |
| 22,5 | Bouton |
| 23,0 | La pancarte bascule |
| 24,0 | Accord final, tenue jusqu'à 25 |

## Carte des repères musicaux
Tarantelle de Noël originale, 6/8 rapide, ré mineur → ré majeur.
- **Instruments** :
  - mandoline (corde pincée en trémolo)
  - accordéon (anches synthétisées)
  - tambourin, grelots
  - contrebasse pizz
  - boîte à musique pour la page de Luca
- **0–1,5** : accordéon seul, mineur, un peu « triste ». Coup sourd + cymbale à 1,0 ; silence 1,25–1,5.
- **1,5** : tutti en majeur, grelots.
- **4–14** : la tarantelle complète. Chaque saveur est une phrase de 2,5 mesures ; une note de mandoline par garniture qui tombe.
- **14–16,5** : retombée, boîte à musique + accordéon.
- **16,5–21** : reprise, tambourin plein.
- **21–25** : thème final, accord final à 24,0.

## Design sonore
| Section | Ambiance | Bruitages |
|---|---|---|
| Toutes | pièce chaude, horloge discrète | tours de page (swish), pop-ups (claquement + froissement), cartons (thump) |
| Accroche | – | chute de boîte, tampon, bouffée de papier |
| Révélation | – | carillon des confettis |
| Saveurs | – | glaçage qui glisse (tirette), garnitures en petits tics |
| Luca | – | charnière |
| Rue | voix lointaines, scooter au loin | guirlande « tink », épingle au bout d'un fil |
| Fin | – | volets de la réglette, bouton qui bat |
