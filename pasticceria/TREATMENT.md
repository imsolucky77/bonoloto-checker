# La Pasticceria di Gràcia: « Il libro di Natale »

Publicité verticale de Noël, 1080×1920, 30 i/s, **42,5 s** (25 s au départ ; allongé pour que chaque texte reste lisible : caractères / 12 + 1 s), style **Paper Pop-up Book**, castillan avec touches d'italien, sans voix.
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
- **Accroche** (0–4) : la boîte grise, le tampon NO.
- **Promesse** (4–8) : le vrai panettone.
- **Boucle ouverte** (8–27) : 4 saveurs, compteur.
- **Preuve** (27–31) : le maître pâtissier.
- **Récompense** (31–42,5) : la rue (plan large du livre), l'adresse, la commande.

## Liste des plans (version finale, 42,5 s)
| # | Temps | Page / cadre | Mécanisme | Texte (≤ 6 mots) |
|---|---|---|---|---|
| 1 | 0–4 | Page nuit, face puis serré. Une boîte grise « PANETTONE » sans marque tombe. | À 1,0 s le tampon rouge « NO » s'abat : secousse, bouffée de papier. | « ¿Otra vez panettone del súper? » (0,05–3,75) |
| 2 | 4–8 | Tour de page. Page rose à rosaces dorées. | La photo `panettone.jpg` jaillit en carte pop-up ; paillettes ; « Hecho en Gràcia » doré sur la page. | « Este año, regala uno de verdad. » (4,2–7,75) |
| 3 | 8–14,5 | Page crème `#F7EFE0`. Panettone en papier : caissette, dôme. | Glaçage puis amandes. Médaille « 1/4 ». | « 4 sabores · ¿cuál eliges? » (8,15–11,1) puis « Clásico · el de toda la vida » (11,2–14,25) |
| 4 | 14,5–19 | Tour de page. Fond `#DCEAC6`. | Glaçage vert, granillo. « 2/4 ». | « Pistacho · crema y granillo de pistacho » (14,7–18,75) |
| 5 | 19–23 | Tour de page. Fond chocolat `#3A241C`. | Glaçage chocolat, copeaux. « 3/4 ». | « Chocolate · para los más golosos » (19,2–22,75) |
| 6 | 23–27 | Tour de page. Fond `#EED8BA`. | Glaçage caramel, noisettes. « 4/4 ». | « Avellana · tostada y crujiente » (23,2–26,75) |
| 7 | 27–31 | Tour de page. Page crème, poussée caméra. | La photo de Luca se lève comme une porte ; ruban tricolore. | « Luca Illiano · maestro pastelero » (27,2–30,75) |
| 8 | 31–37,5 | Tour de page vu en **plan large** : tout le livre ouvert sur le bureau en noyer, puis la grue descend vers la rue Verdi. | Façade terracotta, store, plaque, n° 58, guirlande qui s'allume (32,4), épingle (33,0), photo `entrada_tienda.jpg` encadrée ; plan 3/4 serré à 35,0. | « Carrer de Verdi, 58 · Te esperamos aquí. » (33,0–37,25) |
| 9 | 37,5–42,5 | Dernière page, nuit à rosaces. | Le carreau-logo se lève ; paillettes ; ruban ; bouton doré qui bat (38,85). À 40,0 la pancarte bascule. | « Buon Natale » puis « Verdi, 58 · Gràcia » + « Encarga el tuyo » |

Transitions dans le médium : tours de page sur le temps. Aucun fondu.

## Feuille de temps (6/8, noire pointée = 120 → 1 mesure = 1,0 s)
| Temps | Événement |
|---|---|
| 0,22 | La boîte tombe |
| 1,0 | **Coup sourd + cymbale**, tampon NO, secousse |
| 3,75–4,0 | Respiration |
| 4,0 | **Révélation** : tour de page, coup, cascade de grelots |
| 8,0 · 14,5 · 19,0 · 23,0 | Tours de page des saveurs ; glaçage, puis garniture (une note de mandoline par pluie) |
| 27,0 | Luca, charnière à 27,15 |
| 31,0 | Rue : plan large du livre, cymbale |
| 31,9 · 32,4 · 33,0 | Store, guirlande, épingle |
| 37,5 | Page finale |
| 38,85 | Bouton |
| 40,0 | La pancarte bascule |
| 41,0 | Accord final, tenu jusqu'à 42,5 |

## Carte des repères musicaux
Tarantelle de Noël originale, 6/8, ré mineur → ré majeur (`music/score.py`).
- **Instruments** : mandoline (trémolo), accordéon musette, tambourin, grelots, contrebasse pizz, boîte à musique pour Luca.
- **0–4** : accordéon mineur, un peu « triste ». Coup sourd + cymbale à 1,0 ; respiration 3,75–4,0.
- **4–8** : tutti en majeur, grelots.
- **8–27** : la tarantelle complète, une note de mandoline par garniture.
- **27–31** : boîte à musique + accordéon, sans tambourin.
- **31–37,5** : reprise, tambourin plein.
- **37,5–42,5** : thème final, accord final à 41,0.

## Design sonore
| Section | Ambiance | Bruitages |
|---|---|---|
| Toutes | pièce chaude, feu de bois discret | tours de page (swish), pop-ups (claquement + froissement), cartons (thump) |
| Accroche | – | chute de boîte, tampon, bouffée de papier |
| Révélation | – | carillon des confettis |
| Saveurs | – | glaçage qui glisse (tirette), garnitures en petits tics |
| Luca | – | charnière |
| Rue | rue calme, pas, circulation lointaine | guirlande « tink », épingle au bout d'un fil |
| Fin | – | volets de la réglette, bouton qui bat |
