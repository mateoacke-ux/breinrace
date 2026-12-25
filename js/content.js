// ALLE VRAGEN. Zelf aanpassen mag: volg gewoon het voorbeeld.
const VRAGEN = {
  // [vraag, juist, fout, fout, fout, weetje]
  start: [
    ['Hoeveel harten heeft een octopus?', '3', '1', '2', '8', 'En zijn bloed is blauw!'],
    ['Welke planeet is de grootste van ons zonnestelsel?', 'Jupiter', 'Saturnus', 'Aarde', 'Neptunus', 'De aarde past er meer dan duizend keer in.'],
    ['In welk land ligt Machu Picchu?', 'Peru', 'Mexico', 'Brazilië', 'Spanje', 'De Inca\'s bouwden die stad hoog in de Andes.'],
    ['Welke kleur krijg je als je blauwe en gele verf mengt?', 'Groen', 'Paars', 'Oranje', 'Rood'],
    ['Hoeveel botten heeft een volwassen mens ongeveer?', '206', '96', '412', '1000', 'Een baby heeft er meer: sommige groeien later aan elkaar.'],
    ['Welk dier slaapt met één oog open?', 'Dolfijn', 'Egel', 'Koala', 'Hamster', 'Eén helft van zijn hersenen blijft wakker.'],
    ['Van welk blok bouw je in Minecraft een portaal naar de Nether?', 'Obsidiaan', 'Diamant', 'Bedrock', 'Goud'],
    ['Wat is de hoofdstad van Australië?', 'Canberra', 'Sydney', 'Melbourne', 'Perth', 'Bijna iedereen denkt Sydney!'],
    ['Met hoeveel spelers begint een profploeg aan een voetbalmatch?', '11', '9', '10', '12', 'De keeper is meegeteld.'],
    ['Wat is het snelste landdier?', 'Jachtluipaard', 'Leeuw', 'Paard', 'Struisvogel', 'Hij haalt ongeveer 100 kilometer per uur.'],
    ['Welk gas halen planten uit de lucht om te groeien?', 'CO₂', 'Helium', 'Neon', 'Waterstof', 'En ze geven ons zuurstof terug.'],
    ['Hoeveel minuten duurt een profmatch voetbal, zonder extra tijd en verlengingen?', '90', '60', '80', '100'],
    ['Hoe noem je een groep leeuwen?', 'Een troep', 'Een zwerm', 'Een school', 'Een vlucht', 'De leeuwinnen doen meestal het jaagwerk.'],
    ['Voor welk land is sushi een typisch gerecht?', 'Japan', 'India', 'Mexico', 'Italië'],
    ['Welk Belgisch lekkers kan je Brussels of Luiks bestellen?', 'Wafel', 'IJsje', 'Taart', 'Pannenkoek', 'In een Luikse wafel zitten stukjes suiker.'],
    ['Hoe heet de tovenaarsschool van Harry Potter in het Nederlands?', 'Zweinstein', 'Zwerkbal', 'Goudgrijp', 'Drakenburg', 'In het Engels heet ze Hogwarts.'],
    ['Hoeveel seconden zitten er in een uur?', '3600', '360', '6000', '2400'],
    ['Wat zit er in de bulten van een kameel?', 'Vet', 'Water', 'Lucht', 'Melk', 'Water bewaart hij dus niet in zijn bulten.'],
    ['Welke zee ligt aan de Belgische kust?', 'Noordzee', 'Oostzee', 'Middellandse Zee', 'Zwarte Zee'],
    ['Hoeveel toetsen heeft een gewone piano?', '88', '66', '100', '52', '52 witte en 36 zwarte.'],
    ['Wie schilderde de Mona Lisa?', 'Leonardo da Vinci', 'Vincent van Gogh', 'Pablo Picasso', 'Pieter Bruegel'],
    ['Wat is het kleinste land ter wereld?', 'Vaticaanstad', 'Monaco', 'Luxemburg', 'Malta', 'Je wandelt er in minder dan een uur doorheen.'],
    ['Hoeveel poten heeft een spin?', '8', '6', '10', '12', 'Een spin is dus geen insect: die hebben er 6.'],
    ['Welke stripheld heeft een hondje dat Bobbie heet?', 'Kuifje', 'Suske', 'Lucky Luke', 'Jommeke'],
    ['Waar staat "www" voor in een webadres?', 'World Wide Web', 'Web Wide World', 'World Web Window', 'Wide Web Wire'],
    ['Welk metaal is vloeibaar op kamertemperatuur?', 'Kwik', 'IJzer', 'Koper', 'Zilver'],
    ['Hoeveel ogen staan er in totaal op een gewone dobbelsteen?', '21', '18', '24', '20', 'Tegenover elkaar liggende kanten zijn samen altijd 7.'],
    ['Welk orgaan pompt je bloed rond?', 'Hart', 'Lever', 'Longen', 'Maag', 'Zo\'n 100.000 slagen per dag.'],
    ['Welk dier legt eieren maar geeft ook melk aan zijn jongen?', 'Vogelbekdier', 'Pinguïn', 'Vleermuis', 'Zeehond'],
    ['Wat is de langste muur ter wereld?', 'Chinese Muur', 'Muur van Hadrianus', 'Berlijnse Muur', 'Muur van Geraardsbergen', 'De Muur van Geraardsbergen is een steile helling.'],
    ['Op welk eiland leven lemuren in het wild?', 'Madagaskar', 'IJsland', 'Cuba', 'Kreta'],
    ['Hoe heet de broer van Mario?', 'Luigi', 'Toad', 'Wario', 'Yoshi'],
    ['Wat kan een struisvogel niet?', 'Vliegen', 'Rennen', 'Eieren leggen', 'Schoppen', 'Rennen kan hij wel: tot 70 kilometer per uur.'],
    ['Welke gasvlam is het heetst?', 'Een blauwe', 'Een rode', 'Een gele', 'Een oranje'],
    ['In welke stad staat het Atomium?', 'Brussel', 'Antwerpen', 'Gent', 'Luik', 'Het stelt een ijzerkristal voor, 165 miljard keer vergroot.'],
    ['Hoelang is het licht van de zon onderweg naar de aarde?', 'Ongeveer 8 minuten', '1 seconde', '1 uur', 'Een hele dag'],
    ['Wat is het zwaarste dier dat ooit geleefd heeft, voor zover we weten?', 'Blauwe vinvis', 'T. rex', 'Mammoet', 'Megalodon', 'Zijn hart weegt zoveel als een kleine piano.'],
    ['Welke taal spreken de meeste mensen in Brazilië?', 'Portugees', 'Spaans', 'Braziliaans', 'Engels'],
    ['Hoe noem je een woord dat achterstevoren precies hetzelfde is, zoals "lepel"?', 'Palindroom', 'Synoniem', 'Rijmwoord', 'Afkorting', 'Nog eentje: parterretrap.'],
    ['Hoeveel vlakken heeft een kubus?', '6', '4', '8', '12'],

    // dieren
    ['Wat staat er elke dag op het menu van een koala?', 'Eucalyptusbladeren', 'Bamboe', 'Bananen', 'Mieren', 'En daarna slaapt hij tot 20 uur per dag.'],
    ['Welke kleur heeft de huid van een ijsbeer onder zijn vacht?', 'Zwart', 'Wit', 'Roze', 'Geel', 'En zijn haren zijn eigenlijk doorzichtig.'],
    ['Welke vogel kan achteruit vliegen?', 'Kolibrie', 'Arend', 'Uil', 'Duif', 'Zijn vleugels slaan tientallen keren per seconde.'],
    ['Welk dier maakt drolletjes in de vorm van blokjes?', 'Wombat', 'Luiaard', 'Kangoeroe', 'Giraf', 'Handig: blokjes rollen niet weg.'],
    ['Welk dier kan zijn kop ongeveer 270 graden draaien?', 'Uil', 'Giraf', 'Paard', 'Kikker', 'Zijn ogen zelf kan hij bijna niet bewegen.'],
    ['Bij welk dier wordt het mannetje zwanger?', 'Zeepaardje', 'Dolfijn', 'Kangoeroe', 'Krokodil', 'Hij draagt de eitjes in een buidel op zijn buik.'],
    ['Wat doen zeeotters soms terwijl ze slapen?', 'Elkaars poot vasthouden', 'Fluiten', 'Met stenen gooien', 'Rondjes zwemmen', 'Zo drijven ze niet uit elkaar.'],
    ['Hoe hangen de meeste vleermuizen als ze slapen?', 'Ondersteboven', 'Aan één oor', 'Aan hun tanden', 'Aan hun neus'],
    ['Waardoor worden flamingo\'s roze?', 'Door wat ze eten', 'Door de zon', 'Door koud water', 'Door verliefd te zijn', 'Hun kuikens zijn grijs.'],
    ['Van welk dier komt kasjmierwol?', 'Geit', 'Konijn', 'Kameel', 'Hond'],

    // games, spel en speelgoed
    ['Hoe heet de schurk die prinses Peach vaak ontvoert?', 'Bowser', 'Goomba', 'Toad', 'Yoshi'],
    ['Welk type Pokémon is Pikachu?', 'Elektrisch', 'Vuur', 'Water', 'Gras'],
    ['In welke game vul je lijnen met vallende blokken?', 'Tetris', 'Pac-Man', 'Pong', 'Snake', 'Tetris werd bedacht in 1984.'],
    ['Door wie wordt Pac-Man achtervolgd?', 'Spoken', 'Zombies', 'Draken', 'Robots'],
    ['Wat voor dier is Sonic?', 'Egel', 'Vos', 'Kat', 'Muis', 'De vos is zijn vriend Tails.'],
    ['Hoe heet de held in het groen uit The Legend of Zelda?', 'Link', 'Zelda', 'Ganon', 'Kirby', 'Zelda is de prinses, niet de held.'],
    ['Hoe heet de stiekeme verrader in Among Us?', 'Impostor', 'Creeper', 'Crewmate', 'Joker'],
    ['Welk schaakstuk mag over andere stukken springen?', 'Paard', 'Toren', 'Loper', 'Dame'],
    ['Uit welk land komt LEGO?', 'Denemarken', 'Zweden', 'Duitsland', 'Japan', 'De naam komt van "leg godt": speel goed.'],

    // sport
    ['Welke sport speel je op Wimbledon?', 'Tennis', 'Golf', 'Rugby', 'Voetbal', 'Op gras, en de spelers dragen er wit.'],
    ['Met hoeveel spelers per ploeg sta je op een gewoon basketbalveld?', '5', '6', '7', '4'],
    ['Welke kleur heeft de trui van de leider in de Tour de France?', 'Geel', 'Groen', 'Roze', 'Blauw'],
    ['Welke Belgische wielrenner heeft als bijnaam "de Kannibaal"?', 'Eddy Merckx', 'Tom Boonen', 'Wout van Aert', 'Remco Evenepoel', 'Omdat hij altijd alles wilde winnen.'],
    ['Hoe ver loop je bij een marathon?', 'Ongeveer 42 km', 'Ongeveer 21 km', 'Ongeveer 60 km', 'Precies 30 km'],
    ['Hoeveel kegels staan er klaar als je gaat bowlen?', '10', '9', '12', '15', 'Gooi je ze in één keer om? Strike!'],
    ['Hoe heten de Belgische basketbalvrouwen?', 'Belgian Cats', 'Red Flames', 'Red Panthers', 'Red Dragons', 'De Flames voetballen, de Panthers spelen hockey.'],

    // muziek
    ['Hoeveel snaren heeft een gewone viool?', '4', '5', '6', '8'],
    ['Welke Belg vond de saxofoon uit?', 'Adolphe Sax', 'Toots Thielemans', 'Stromae', 'Jacques Brel', 'Hij kwam uit Dinant.'],
    ['Uit welk land komt de popgroep ABBA?', 'Zweden', 'Noorwegen', 'Engeland', 'Duitsland'],
    ['Waar staat de K voor in K-pop?', 'Korea', 'Kids', 'Karaoke', 'Kyoto'],

    // film en strip
    ['Hoe heet de sneeuwman in Frozen?', 'Olaf', 'Sven', 'Kristoff', 'Hans', 'Hij is dol op warme knuffels.'],
    ['Wat voor dier is Nemo uit Finding Nemo?', 'Clownvis', 'Goudvis', 'Zeepaardje', 'Haai'],
    ['Hoe heet de papa van Simba in The Lion King?', 'Mufasa', 'Scar', 'Timon', 'Zazu', 'Scar is zijn gemene oom.'],
    ['Wat betekent "hakuna matata"?', 'Geen zorgen', 'Goede nacht', 'Ik heb honger', 'Kleine leeuw', 'Het is Swahili, een taal uit Oost-Afrika.'],
    ['Hoe heten de gele helpers van Gru in Verschrikkelijke Ikke?', 'Minions', 'Smurfen', 'Oempa Loempa\'s', 'Gremlins'],
    ['Wie bedacht de Smurfen?', 'Peyo', 'Hergé', 'Willy Vandersteen', 'Morris', 'Peyo was een Belg. Zijn echte naam was Pierre Culliford.'],

    // België en de wereld
    ['Welke rivier stroomt door Antwerpen?', 'Schelde', 'Maas', 'Leie', 'IJzer'],
    ['Hoeveel officiële talen heeft België?', '3', '1', '2', '4', 'Nederlands, Frans en Duits.'],
    ['Welk beroemd beeldje in Brussel staat de hele dag te plassen?', 'Manneken Pis', 'Brabo', 'Atomium', 'Kleine Zeemeermin', 'Hij heeft meer dan duizend kostuums.'],
    ['Welke Belgische stad is wereldberoemd om haar diamant?', 'Antwerpen', 'Oostende', 'Hasselt', 'Namen'],
    ['Welk land heeft de vorm van een laars?', 'Italië', 'Spanje', 'Zweden', 'Polen'],
    ['Bij welk land hoort Paaseiland, met zijn reusachtige stenen hoofden?', 'Chili', 'Mexico', 'Griekenland', 'Japan', 'Die hoofden hebben ook een lijf, vaak onder de grond.'],
    ['Welk fabeldier staat op de vlag van Wales?', 'Draak', 'Eenhoorn', 'Griffioen', 'Zeemeermin'],
    ['Van welk land kreeg Amerika het Vrijheidsbeeld cadeau?', 'Frankrijk', 'Engeland', 'Spanje', 'Nederland'],

    // eten
    ['Welk fruit is voor plantkundigen een echte bes?', 'Banaan', 'Aardbei', 'Framboos', 'Kers', 'De aardbei is er dus géén!'],
    ['Wat is het hoofdingrediënt van guacamole?', 'Avocado', 'Erwten', 'Komkommer', 'Broccoli'],
    ['Van welk graan maak je popcorn?', 'Maïs', 'Rijst', 'Tarwe', 'Haver', 'Een druppeltje water in de korrel laat hem ontploffen.'],
    ['Welk eten kan heel lang goed blijven, soms zelfs duizenden jaren?', 'Honing', 'Brood', 'Yoghurt', 'Eieren'],
    ['Welke dure specerij komt uit een krokus?', 'Saffraan', 'Kaneel', 'Peper', 'Vanille', 'Je plukt ze met de hand, draadje per draadje.'],

    // wetenschap en gekke feiten
    ['Welke planeet van ons zonnestelsel is het heetst?', 'Venus', 'Mercurius', 'Mars', 'Jupiter', 'Het is er ongeveer 460 graden, door de dikke lucht.'],
    ['Wat gaat het snelst?', 'Licht', 'Geluid', 'Een raket', 'Een straaljager', 'Daarom zie je de bliksem vóór je de donder hoort.'],
    ['Waar zit het kleinste botje van je lichaam?', 'In je oor', 'In je neus', 'In je pink', 'In je kleine teen', 'Het heet de stijgbeugel en is zo\'n 3 millimeter groot.'],
    ['Welke kleur heeft de zwarte doos van een vliegtuig?', 'Oranje', 'Zwart', 'Wit', 'Blauw', 'Zo vind je ze na een ongeluk sneller terug.'],
    ['Welke letter komt het vaakst voor in het Nederlands?', 'E', 'A', 'N', 'S'],
    ['In welke taal is "arigato" een bedankje?', 'Japans', 'Italiaans', 'Spaans', 'Turks']
  ],

  // Wat weet je over...? Vier trefwoorden: [getoond woord, ook goed, ook goed...]
  weten: [
    ['Pinguïns', ['Zuidpool en ijs', 'Zuidpool', 'Antarctica', 'pool', 'ijs', 'sneeuw', 'koud', 'kou'], ['Zwemmen', 'zwemt', 'zwemmer', 'duiken', 'duikt', 'zee', 'water', 'vis', 'vissen'], ['Zwart-wit', 'zwart', 'wit'], ['Vogel die niet vliegt', 'vogel', 'vogels', 'niet vliegen', 'vliegen', 'vleugels', 'vliegt niet', 'ei', 'eieren']],
    ['De maan', ['Astronauten', 'astronaut', 'Neil Armstrong', 'Armstrong', 'raket', 'maanlanding', 'Apollo', 'ruimte', 'NASA'], ['Kraters', 'krater', 'stenen', 'rotsen', 'stof'], ['Eb en vloed', 'getijden', 'eb', 'vloed', 'zee'], ['Nacht', 'volle maan', 'halve maan', 'volle', 'donker', 'weerwolf', 'slapen', 'avond', 'sterren']],
    ['Frietjes', ['Aardappel', 'aardappelen', 'aardappels', 'patat', 'patatten', 'patatje'], ['Mayonaise', 'mayo', 'saus', 'sauzen', 'ketchup', 'zout', 'curry', 'andalouse'], ['Frituur', 'frietkot', 'frituren', 'frietketel', 'frituurpan', 'vet', 'olie', 'airfryer', 'bakken'], ['België', 'Belgisch', 'Belgen', 'Brussel']],
    ['Minecraft', ['Creeper', 'creepers', 'zombie', 'zombies', 'monsters', 'monster', 'mobs', 'enderman', 'skelet', 'ender dragon'], ['Blokken', 'blok', 'blokjes', 'kubus', 'bouwen', 'huis', 'vierkant'], ['Steve of Alex', 'Steve', 'Alex'], ['Mijnen naar diamant', 'diamant', 'diamanten', 'diamond', 'pickaxe', 'houweel', 'mijnen', 'mijn', 'graven', 'craften', 'goud']],
    ['Vulkanen', ['Lava', 'magma', 'heet', 'vuur'], ['Uitbarsting', 'uitbarsten', 'barst uit', 'ontploffen', 'ontploffing', 'eruptie'], ['Pompeï en de Vesuvius', 'Pompei', 'Vesuvius', 'Etna', 'Italie', 'IJsland', 'Hawaii'], ['As en rook', 'as', 'aswolk', 'rook', 'wolk', 'rookwolk']],
    ['Dinosaurussen', ['Uitgestorven', 'dood', 'meteoriet', 'meteoor', 'komeet', 'asteroide', 'inslag'], ['T. rex', 'trex', 'tyrannosaurus', 'tyrannosaurus rex', 'triceratops', 'raptor', 'velociraptor'], ['Fossielen', 'fossiel', 'botten', 'bot', 'skelet', 'museum'], ['Jurassic World', 'Jurassic Park', 'jurassic', 'jura', 'film']],
    ['Halloween', ['31 oktober', 'oktober', '31', 'herfst'], ['Pompoen', 'pompoenen', 'pumpkin'], ['Snoep', 'trick or treat', 'snoepjes', 'snoepen', 'aanbellen'], ['Eng verkleed', 'verkleden', 'verkleed', 'kostuum', 'kostuums', 'eng', 'griezelen', 'griezelig', 'spook', 'spoken', 'heks', 'heksen', 'masker', 'vampier', 'zombie', 'skelet']],
    ['Honden', ['Blaffen', 'blaft', 'woef', 'waf', 'blaf'], ['Wolf', 'wolven'], ['Puppy', 'puppies', 'puppys', 'pup', 'pups', 'schattig'], ['Uitlaten aan de leiband', 'wandelen', 'wandeling', 'leiband', 'leash', 'riem', 'uitlaten', 'buiten']],
    ['De Olympische Spelen', ['Vijf ringen', 'ringen', 'ring', '5 ringen'], ['Griekenland', 'Olympia', 'Athene', 'Grieken', 'Grieks'], ['Medailles', 'medaille', 'goud', 'zilver', 'brons', 'podium', 'winnen'], ['Vlam', 'fakkel', 'vuur', 'toorts']],
    ['Chocolade', ['Cacao', 'cacaobonen', 'cacaoboon', 'bonen', 'boon'], ['België of Zwitserland', 'België', 'Zwitserland', 'Belgisch', 'Zwitsers', 'Belgen'], ['Repen en pralines', 'reep', 'repen', 'praline', 'pralines', 'paasei', 'paaseieren', 'chocomelk', 'chocopasta', 'nutella', 'Milka', 'Leonidas', 'Cote d\'Or'], ['Melk, wit of puur', 'melk', 'melkchocolade', 'wit', 'witte', 'puur', 'pure', 'zwart', 'zwarte', 'fondant', 'bruin']],
    ['Bijen', ['Honing', 'honey', 'honingraat'], ['Steken', 'steekt', 'angel', 'prik', 'prikken', 'steek', 'pijn', 'allergie'], ['Koningin', 'bijenkoningin', 'werkster', 'dar'], ['Bloemen', 'bloem', 'bestuiven', 'bestuiving', 'nectar', 'stuifmeel']],
    ['Piraten', ['Schat', 'schatkist', 'goud', 'schatkaart', 'schatten', 'kaart'], ['Schip', 'schepen', 'boot', 'zee', 'piratenschip', 'zwarte vlag', 'vlag'], ['Papegaai', 'papegaaien'], ['Ooglapje, haak of houten been', 'ooglapje', 'ooglap', 'houten been', 'houten poot', 'haak', 'kapitein haak', 'zwaard', 'hoed']],

    ['Katten', ['Miauwen', 'miauw', 'miauwt', 'spinnen', 'spint', 'purr'], ['Muizen vangen', 'muis', 'muizen', 'jagen', 'jacht', 'vogels'], ['Krabben', 'krabt', 'krabpaal', 'klauwen', 'nagels', 'scherpe nagels'], ['Kattenbak', 'zand', 'bak', 'kattenluik']],
    ['Kerstmis', ['Kerstboom', 'boom', 'kerstballen', 'ballen', 'piek', 'lichtjes', 'versiering'], ['Kerstman', 'santa', 'slee', 'rendier', 'rendieren', 'rudolf'], ['Cadeautjes', 'cadeaus', 'cadeau', 'cadeautje', 'pakjes', 'kado', 'geschenken'], ['25 december', 'december', '25', '24 december', 'winter', 'sneeuw']],
    ['Pizza', ['Kaas', 'mozzarella'], ['Italië', 'Italiaans', 'Italianen', 'Napels'], ['Tomatensaus', 'tomaat', 'tomaten', 'saus'], ['Salami of ananas', 'salami', 'pepperoni', 'ananas', 'hawaii', 'ham', 'champignons', 'margherita', 'margarita', 'topping']],
    ['Haaien', ['Scherpe tanden', 'tanden', 'tand', 'gebit', 'scherp', 'bijten', 'bijt'], ['Vin', 'vinnen', 'rugvin'], ['Zee', 'oceaan', 'water', 'zwemmen', 'vis', 'vissen'], ['Jaws, Baby Shark of Megalodon', 'Jaws', 'Baby Shark', 'megalodon', 'film', 'liedje']],
    ['YouTube', ['Filmpjes', 'filmpje', 'video', 'videos', 'kijken', 'shorts', 'vlog', 'vlogs'], ['Abonneren', 'abonnee', 'abonnees', 'subscribe', 'subscribers', 'subs', 'kanaal', 'channel'], ['Duimpje', 'duim', 'like', 'liken', 'likes', 'reacties', 'comments'], ['Reclame', 'reclames', 'advertentie', 'advertenties', 'ads', 'ad', 'geld', 'geld verdienen']],
    ['Ridders', ['Zwaard', 'zwaarden', 'lans', 'schild', 'vechten', 'strijd', 'wapen', 'wapens'], ['Harnas', 'helm', 'pantser', 'ijzer', 'maliënkolder'], ['Kasteel', 'burcht', 'kastelen', 'koning', 'middeleeuwen', 'toren'], ['Paard', 'paarden', 'toernooi', 'steekspel']],
    ['De tandarts', ['Boren', 'boor', 'boort', 'boormachine', 'lawaai'], ['Gaatjes', 'gaatje', 'gat', 'cariës', 'vulling'], ['Beugel', 'blokjes', 'orthodontist', 'braces', 'plaatje'], ['Tandenborstel', 'tandpasta', 'poetsen', 'tanden poetsen', 'flossen', 'flosdraad']],
    ['Parijs', ['Eiffeltoren', 'eifeltoren', 'eiffel', 'toren'], ['Frankrijk', 'Frans', 'Fransen', 'hoofdstad'], ['Disneyland', 'Disney', 'Mickey Mouse', 'pretpark'], ['Mona Lisa in het Louvre', 'Louvre', 'Mona Lisa', 'museum', 'schilderij']],
    ['De bioscoop', ['Popcorn', 'snoep', 'cola', 'nachos', 'drinken', 'eten'], ['Groot scherm', 'scherm', 'doek', 'film', 'films', 'filmdoek'], ['Ticket', 'tickets', 'kaartje', 'kaartjes', 'betalen', 'Kinepolis'], ['Donkere zaal', 'donker', 'zaal', 'stil', 'stoel', 'stoelen', 'zetel', 'zetels']],
    ['Olifanten', ['Slurf', 'neus', 'lange neus', 'trompetteren'], ['Grote oren', 'oren', 'oor', 'flaporen', 'dombo', 'dumbo'], ['Slagtanden', 'ivoor', 'slagtand', 'tanden', 'stropers'], ['Groot en grijs', 'groot', 'grijs', 'grijze', 'zwaar', 'dik', 'reus']],
    ['LEGO', ['Blokjes', 'blokken', 'blok', 'steentjes', 'stenen', 'bakstenen', 'bricks', 'plastic'], ['Bouwen', 'bouwt', 'bouw', 'handleiding', 'boekje', 'ineensteken'], ['Au, erop trappen', 'trappen', 'op trappen', 'au', 'pijn', 'pijn aan je voet', 'voet', 'op staan'], ['Denemarken of Legoland', 'Denemarken', 'Deens', 'Legoland', 'Billund', 'pretpark']],
    ['Pokémon', ['Pikachu', 'Charizard', 'Eevee', 'Mewtwo', 'Bulbasaur', 'Charmander', 'Squirtle'], ['Pokébal', 'Pokeball', 'bal', 'vangen', 'catch'], ['Kaarten', 'kaart', 'kaartjes', 'ruilen', 'verzamelen', 'cards'], ['Ash of een andere trainer', 'Ash', 'trainer', 'trainers', 'team rocket', 'gevecht', 'vechten', 'gym', 'evolueren', 'evolutie']]
  ],

  // Puzzel: drie verbanden met telkens vier woorden
  puzzel: [
    [['Harry Potter', ['harry potter', 'potter', 'zweinstein', 'hogwarts', 'tovenaar', 'tovenaars', 'toveren'], ['BRIL', 'LITTEKEN', 'UIL', 'TOVERSTOK']], ['Voetbal', ['voetbal', 'voetballen', 'voetbalwedstrijd', 'voetbalmatch', 'soccer', 'match'], ['DOEL', 'BUITENSPEL', 'SCHEIDSRECHTER', 'PENALTY']], ['Kerst', ['kerst', 'kerstmis', 'kerstman', 'christmas'], ['DENNENBOOM', 'RENDIER', 'SLEE', 'PIEK']]],
    [['Strand', ['strand', 'zee', 'kust', 'vakantie', 'zomer', 'beach'], ['ZAND', 'SCHELP', 'PARASOL', 'GOLVEN']], ['Muziek', ['muziek', 'muziekinstrument', 'instrumenten', 'orkest', 'band', 'zingen', 'concert'], ['TROMMEL', 'NOOT', 'KOOR', 'DIRIGENT']], ['Voordeur', ['deur', 'voordeur', 'huis', 'deuren', 'ingang'], ['KLINK', 'DREMPEL', 'BRIEVENBUS', 'SLOT']]],
    [['Pizza', ['pizza', 'italie', 'pizzeria', 'italiaans', 'pizzas'], ['KAAS', 'OVEN', 'TOMAAT', 'SALAMI']], ['Ruimte', ['ruimte', 'heelal', 'ruimtevaart', 'sterren', 'space', 'universum', 'astronaut', 'zonnestelsel'], ['RAKET', 'KOMEET', 'ZWART GAT', 'PLANEET']], ['School', ['school', 'klas', 'les', 'leerkracht', 'onderwijs'], ['SPEELPLAATS', 'RAPPORT', 'JUF', 'HUISWERK']]],
    [['Verjaardag', ['verjaardag', 'verjaardagsfeest', 'feest', 'jarig', 'feestje', 'verjaren', 'birthday'], ['TAART', 'KAARSJES', 'CADEAU', 'SLINGER']], ['Koning', ['koning', 'koningin', 'koninklijk', 'kasteel', 'prins', 'koningshuis', 'royal'], ['SCEPTER', 'TROON', 'PALEIS', 'HOFNAR']], ['Computer', ['computer', 'laptop', 'pc', 'computers', 'gamen'], ['MUIS', 'SCHERM', 'TOETSENBORD', 'USB-STICK']]],
    [['Winter', ['winter', 'sneeuw', 'koud', 'kou', 'ijs', 'vriezen'], ['SJAAL', 'IJSPEGEL', 'MUTS', 'SCHAATS']], ['Spin', ['spin', 'spiderman', 'spinnen', 'spider man', 'spider'], ['WEB', 'ACHT POTEN', 'HARIG', 'TARANTULA']], ['Bibliotheek', ['bibliotheek', 'boek', 'boeken', 'lezen', 'bib'], ['STILTE', 'BLADZIJDE', 'SCHRIJVER', 'VERHAAL']]],
    [['Fiets', ['fiets', 'fietsen', 'wielrennen', 'velo', 'koers', 'wielrenner'], ['ZADEL', 'KETTING', 'STUUR', 'TRAPPER']], ['Pasen', ['pasen', 'paas', 'paashaas', 'paasfeest', 'paaseieren', 'paasei'], ['EIEREN', 'HAAS', 'KLOKKEN', 'CHOCOLADE']], ['Ziekenhuis', ['ziekenhuis', 'dokter', 'ziek', 'hospitaal', 'arts', 'gezondheid', 'hospital'], ['AMBULANCE', 'SPUIT', 'PLEISTER', 'RÖNTGENFOTO']]],
    [['Kamperen', ['kamperen', 'camping', 'kamp', 'kampeer', 'op kamp', 'scouts', 'chiro'], ['TENT', 'SLAAPZAK', 'ZAKLAMP', 'VUURTJE']], ['Zwembad', ['zwembad', 'zwemmen', 'zwemles', 'zwemmer'], ['CHLOOR', 'REDDER', 'BIKINI', 'BADMUTS']], ['Tandarts', ['tandarts', 'tanden', 'tand', 'gebit', 'mond'], ['BOOR', 'BEUGEL', 'GAATJE', 'GLAZUUR']]],
    [['Egypte', ['egypte', 'egyptisch', 'egyptenaren', 'oude egypte', 'egyptenaar'], ['PIRAMIDE', 'MUMMIE', 'FARAO', 'SFINX']], ['Paard', ['paard', 'paarden', 'paardrijden', 'pony', 'manege'], ['HOEFIJZER', 'STAL', 'MANEN', 'GALOP']], ['Brandweer', ['brandweer', 'brandweerman', 'brandweermannen', 'brand', 'vuur', 'brandweerwagen', 'blussen'], ['LADDER', 'SIRENE', 'WATERSLANG', 'ROOKMELDER']]],
    [['Trein', ['trein', 'treinen', 'station', 'nmbs', 'treinstation', 'spoorweg'], ['SPOOR', 'PERRON', 'WAGON', 'CONDUCTEUR']], ['Circus', ['circus', 'circustent', 'circusartiest'], ['CLOWN', 'TRAPEZE', 'PISTE', 'JONGLEUR']], ['Regen', ['regen', 'regenen', 'regent', 'regenweer', 'slecht weer', 'weer', 'nat'], ['PARAPLU', 'PLAS', 'LAARZEN', 'WOLK']]],
    [['Vliegtuig', ['vliegtuig', 'vliegtuigen', 'vliegen', 'luchthaven', 'vlucht', 'vliegveld'], ['PILOOT', 'COCKPIT', 'LANDINGSBAAN', 'STEWARD']], ['Piraten', ['piraat', 'piraten', 'piratenschip', 'zeerover', 'zeerovers'], ['OOGLAPJE', 'SCHATKAART', 'PAPEGAAI', 'HOUTEN BEEN']], ['Boerderij', ['boerderij', 'boer', 'boeren', 'boerin', 'landbouw', 'farm'], ['TRACTOR', 'KOE', 'SCHUUR', 'HOOI']]],
    [['Halloween', ['halloween', 'griezelen', 'griezelig', 'eng', 'griezel', 'horror'], ['POMPOEN', 'SPOOK', 'HEKS', 'SKELET']], ['Tennis', ['tennis', 'tennissen', 'tennisser', 'tenniswedstrijd', 'tennismatch'], ['RACKET', 'NET', 'OPSLAG', 'GRAVEL']], ['Ontbijt', ['ontbijt', 'ontbijten', 'ochtend', 'morgen', 'breakfast', 'brunch', 'eten'], ['CORNFLAKES', 'CROISSANT', 'CONFITUUR', 'YOGHURT']]],
    [['Zet er "bal" achter', ['bal', 'ballen', 'balsport', 'balsporten', 'eindigt op bal', 'woorden met bal'], ['VOET', 'SNEEUW', 'BASKET', 'GEHAKT']], ['Planeten', ['planeet', 'planeten', 'ruimte', 'zonnestelsel', 'heelal'], ['MARS', 'VENUS', 'SATURNUS', 'JUPITER']], ['Schaken', ['schaken', 'schaak', 'schaakstukken', 'schaakstuk', 'schaakbord', 'schaakspel', 'chess'], ['TOREN', 'LOPER', 'PAARD', 'DAME']]],
    [['Super Mario', ['mario', 'super mario', 'mario kart', 'mario bros', 'nintendo'], ['LUIGI', 'PEACH', 'BOWSER', 'GOOMBA']], ['Sinterklaas', ['sinterklaas', 'sint', 'sint nicolaas', '6 december', 'sinterklaasfeest'], ['MIJTER', 'STOOMBOOT', 'SCHOEN', 'PEPERNOOT']], ['Kapper', ['kapper', 'haar', 'haren', 'kapsel', 'kapsalon', 'kapster', 'haren knippen', 'knippen'], ['SCHAAR', 'KAM', 'SHAMPOO', 'FÖHN']]],
    [['Bijen', ['bij', 'bijen', 'bijtje', 'bijenkorf', 'imker', 'honingbij'], ['HONING', 'ANGEL', 'KORF', 'ZOEMEN']], ['Japan', ['japan', 'japans', 'tokio', 'japanners'], ['SUSHI', 'SAMOERAI', 'KIMONO', 'MANGA']], ['Foto\'s maken', ['foto', 'fotos', 'fotograferen', 'fotograaf', 'camera', 'fototoestel', 'fotografie', 'fotocamera'], ['LENS', 'FLITS', 'SELFIE', 'STATIEF']]]
  ],

  // Finale: vijf trefwoorden
  finale: [
    ['Typisch Belgisch eten', ['Wafels', 'wafel', 'Brusselse wafel', 'Luikse wafel'], ['Chocolade', 'chocola', 'pralines', 'praline'], ['Stoofvlees', 'stoverij', 'stoofpot'], ['Mosselen', 'mossel'], ['Frieten', 'friet', 'frietjes', 'frit', 'patatten']],
    ['Kleuren van de regenboog', ['Rood'], ['Oranje'], ['Geel'], ['Groen'], ['Blauw of paars', 'blauw', 'indigo', 'violet', 'paars', 'lichtblauw', 'donkerblauw']],
    ['Mario Kart', ['Banaan', 'bananen', 'bananenschil'], ['Schild', 'schilden', 'shell', 'rode shell', 'blauwe shell', 'groene shell', 'schelp', 'schildpad'], ['Nintendo', 'switch', 'wii', 'gamen', 'game'], ['Bowser, Peach of Luigi', 'Bowser', 'Peach', 'Luigi', 'Yoshi', 'Toad', 'Wario', 'Donkey Kong', 'Waluigi', 'Rosalina', 'Daisy'], ['Racen', 'race', 'racet', 'rainbow road', 'racebaan', 'circuit', 'baan', 'finish', 'auto', 'karten', 'snel']],
    ['Planeten van ons zonnestelsel', ['Mars of de aarde', 'Mars', 'aarde', 'earth'], ['Saturnus', 'saturn'], ['Venus of Mercurius', 'Venus', 'Mercurius', 'mercury'], ['Neptunus of Uranus', 'Neptunus', 'uranus', 'neptune'], ['Jupiter']],
    ['Egypte', ['Piramides', 'piramide', 'piramiden', 'sfinx'], ['Farao', 'faraos', 'cleopatra', 'toetanchamon', 'tutankhamun'], ['Nijl', 'rivier', 'krokodil', 'krokodillen'], ['Mummie', 'mummies', 'sarcofaag', 'graf'], ['Woestijn', 'sahara', 'kameel', 'kamelen', 'zand', 'warm', 'heet']],
    ['Harry Potter', ['Zweinstein', 'hogwarts', 'griffoendor', 'gryffindor', 'zwadderich'], ['Ron', 'Ron Wemel', 'Wemel', 'Weasley'], ['Hermelien', 'hermione', 'griffel', 'Hermelien Griffel'], ['Voldemort', 'Malfidus', 'Malfoy', 'Sneep', 'litteken'], ['Toveren', 'toverstok', 'toverstaf', 'tovenaar', 'tovenaars', 'magie', 'zwerkbal', 'quidditch', 'perkamentus', 'dumbledore', 'bezem']],
    ['Landen in Europa', ['Nederland of Duitsland', 'Nederland', 'holland', 'Duitsland'], ['Frankrijk of Luxemburg', 'Frankrijk', 'Luxemburg'], ['Spanje of Portugal', 'Spanje', 'Portugal'], ['Italië of Griekenland', 'Italie', 'Griekenland', 'Kroatie'], ['België', 'belgium']],
    ['Superhelden', ['Spider-Man', 'spiderman'], ['Batman', 'robin', 'joker'], ['Superman', 'supergirl', 'cape', 'vliegen'], ['Iron Man of Thor', 'iron man', 'ironman', 'captain america', 'thor', 'black panther', 'avenger', 'hawkeye', 'black widow', 'marvel', 'avengers'], ['Hulk of Wonder Woman', 'Hulk', 'wonder woman', 'flash']],
    ['Een smartphone', ['Bellen', 'telefoneren', 'bel', 'telefoon', 'sms', 'berichten', 'whatsapp'], ['Batterij', 'oplader', 'opladen', 'laden', 'kabel', 'lader'], ['Camera', 'foto', 'selfie', 'fotos', 'filmen'], ['Apps', 'app', 'tiktok', 'instagram', 'snapchat', 'youtube', 'games', 'spelletjes', 'internet'], ['iPhone of Samsung', 'iPhone', 'apple', 'samsung', 'android', 'ios']],
    ['Afrikaanse dieren', ['Leeuw', 'leeuwen', 'luipaard', 'cheetah', 'jachtluipaard'], ['Olifant', 'olifanten'], ['Giraf', 'giraffe', 'giraffen'], ['Zebra', 'zebras'], ['Nijlpaard of neushoorn', 'nijlpaard', 'nijlpaarden', 'neushoorn', 'neushoorns']],
    ['Sinterklaas', ['Paard', 'schimmel', 'slecht weer vandaag', 'dak', 'daken', 'wortel'], ['Piet', 'pieten'], ['Mijter en staf', 'mijter', 'staf', 'boek', 'grote boek'], ['Stoomboot uit Spanje', 'Spanje', 'stoomboot', 'boot', 'pakjesboot'], ['Cadeautjes in je schoen', '6 december', 'december', 'schoen', 'schoentje', 'speculaas', 'cadeautjes', 'cadeau', 'cadeaus', 'snoep', 'mandarijn', 'mandarijnen', 'pepernoten', 'chocolade', 'speelgoed']],
    ['Zwemmen', ['Zwembad', 'bad', 'water', 'zee'], ['Zwembroek of badpak', 'zwembroek', 'bikini', 'badpak'], ['Chloor'], ['Duikbril of badmuts', 'duikbril', 'badmuts', 'bril', 'zwembril', 'bandjes', 'zwembandjes'], ['Schoolslag of crawl', 'schoolslag', 'crawl', 'rugslag', 'vlinderslag', 'baantjes', 'duiken']],

    ['Voetbal', ['Bal', 'ballen'], ['Doelpunt', 'doel', 'goal', 'goals', 'doelpunten', 'scoren', 'score'], ['Scheidsrechter', 'scheids', 'rode kaart', 'gele kaart', 'kaart', 'fluit', 'fluitje', 'ref', 'VAR'], ['Keeper', 'doelman', 'handschoenen', 'keepen'], ['Messi of Ronaldo', 'Messi', 'Ronaldo', 'Mbappe', 'De Bruyne', 'Lukaku', 'Neymar', 'Rode Duivels']],
    ['Dieren op de boerderij', ['Koe', 'koeien', 'stier', 'kalf'], ['Varken', 'varkens', 'big', 'biggetje'], ['Kip', 'kippen', 'haan', 'kuiken', 'hen', 'kuikens'], ['Paard of ezel', 'paard', 'paarden', 'pony', 'ezel', 'ezels'], ['Schaap of geit', 'schaap', 'schapen', 'geit', 'geiten', 'lam', 'lammetje']],
    ['Fruit', ['Appel', 'appels', 'appelen', 'peer', 'peren'], ['Banaan', 'bananen'], ['Sinaasappel of mandarijn', 'sinaasappel', 'sinaasappels', 'appelsienen', 'mandarijn', 'mandarijnen', 'citroen'], ['Aardbei of framboos', 'aardbei', 'aardbeien', 'framboos', 'frambozen', 'bosbes', 'blauwe bes', 'kers', 'kersen'], ['Druif, kiwi of meloen', 'druif', 'druiven', 'kiwi', 'meloen', 'watermeloen', 'ananas', 'mango']],
    ['Muziekinstrumenten', ['Gitaar', 'gitaren', 'basgitaar', 'ukelele'], ['Piano', 'keyboard', 'orgel', 'synthesizer'], ['Drums', 'drum', 'drumstel', 'trommel', 'trom', 'djembe', 'slagwerk'], ['Viool of cello', 'viool', 'cello', 'harp', 'contrabas'], ['Blaasinstrument', 'fluit', 'blokfluit', 'dwarsfluit', 'trompet', 'saxofoon', 'klarinet', 'trombone', 'tuba', 'hoorn']],
    ['Een pretpark', ['Achtbaan', 'rollercoaster', 'achtbanen', 'looping'], ['Wachtrij', 'aanschuiven', 'wachten', 'rij', 'lange rij'], ['Plopsaland, Efteling of Disneyland', 'Plopsaland', 'Plopsa', 'Efteling', 'Disneyland', 'Disney', 'Walibi', 'Bobbejaanland', 'Bellewaerde'], ['Spookhuis', 'draaimolen', 'reuzenrad', 'boomstammen', 'waterattractie', 'botsautos'], ['Snoep en frietjes', 'suikerspin', 'ijsje', 'ijs', 'ijsjes', 'snoep', 'frietjes', 'friet', 'eten', 'popcorn', 'churros']],
    ['De brandweer', ['Vuur', 'brand', 'vlammen', 'rook'], ['Rode wagen', 'rood', 'brandweerwagen', 'wagen', 'auto', 'brandweerauto', 'camion', 'vrachtwagen'], ['Blussen met water', 'blussen', 'water', 'slang', 'brandslang', 'waterslang', 'brandkraan', 'brandblusser'], ['Ladder', 'ladderwagen', 'kat uit de boom', 'kat', 'redden'], ['Sirene en zwaailicht', 'sirene', 'sirenes', 'zwaailicht', 'blauw licht', '112', 'helm', 'alarm']],
    ['School', ['Juf of meester', 'juf', 'meester', 'leraar', 'lerares', 'leerkracht', 'leraren', 'directeur'], ['Huiswerk', 'taak', 'taken', 'toets', 'toetsen', 'examen', 'examens', 'punten', 'rapport'], ['Speelplaats', 'speeltijd', 'pauze', 'vrienden', 'vriendjes', 'spelen'], ['Boekentas', 'rugzak', 'pennenzak', 'boeken', 'pen', 'boek', 'schrift', 'brooddoos'], ['Klas en bord', 'klas', 'bord', 'krijt', 'klaslokaal', 'leren', 'les', 'lessen', 'wiskunde', 'rekenen', 'bank']],
    ['Winter', ['Sneeuw', 'sneeuwman', 'sneeuwpop', 'sneeuwballen', 'sneeuwbal', 'sneeuwt'], ['Muts, sjaal of handschoenen', 'muts', 'sjaal', 'handschoenen', 'wanten', 'jas', 'dikke jas', 'trui'], ['IJs en vrieskou', 'ijs', 'vriezen', 'koud', 'kou', 'vrieskou', 'vorst', 'ijskoud', 'ijspegel'], ['Skiën of schaatsen', 'ski', 'skien', 'schaatsen', 'snowboarden', 'slee', 'sleeen', 'wintersport'], ['Kerst', 'kerstmis', 'kerstboom', 'kerstman', 'december', 'januari', 'nieuwjaar', 'warme chocomelk', 'chocomelk']],
    ['Nederland', ['Amsterdam', 'Rotterdam', 'Den Haag', 'grachten'], ['Oranje', 'koning', 'koningsdag', 'Willem Alexander'], ['Molens', 'molen', 'windmolen', 'windmolens'], ['Tulpen of klompen', 'tulp', 'tulpen', 'klomp', 'klompen', 'bloemen'], ['Kaas', 'Gouda', 'Edam', 'hagelslag', 'kroket', 'stroopwafel', 'stroopwafels', 'frikandel', 'pindakaas', 'drop']],
    ['Australië', ['Kangoeroe', 'kangoeroes', 'kangaroo'], ['Koala', 'koalas', 'wombat'], ['Surfen aan zee', 'surfen', 'surfer', 'zee', 'strand', 'golven', 'haaien', 'haai', 'koraal', 'koraalrif', 'great barrier reef'], ['Sydney', 'opera', 'operagebouw', 'Canberra', 'Melbourne', 'sydney opera house'], ['Spinnen en slangen', 'spin', 'spinnen', 'slang', 'slangen', 'gevaarlijke dieren', 'giftige dieren', 'gevaarlijk', 'giftig', 'krokodil', 'krokodillen']],
    ['Een verjaardag', ['Taart', 'gebak', 'cake', 'cupcakes'], ['Kaarsjes', 'kaars', 'kaarsen', 'uitblazen', 'kaarsjes uitblazen', 'wens'], ['Cadeautjes', 'cadeau', 'cadeaus', 'kado', 'cadeautje', 'pakjes', 'geld'], ['Zingen', 'liedje', 'lang zal ze leven', 'lang zal hij leven', 'happy birthday', 'hiep hiep hoera', 'hoera'], ['Feest met slingers', 'feest', 'feestje', 'slingers', 'slinger', 'ballon', 'ballonnen', 'vrienden', 'uitnodiging']],
    ['Kamperen', ['Tent', 'tenten', 'haringen', 'haring', 'caravan'], ['Slaapzak', 'slaapmat', 'luchtmatras', 'matje', 'slapen', 'matras'], ['Kampvuur', 'vuur', 'marshmallow', 'marshmallows', 'bbq', 'barbecue', 'kookpotje', 'gasvuurtje'], ['Zaklamp', 'zaklantaarn', 'donker', 'lamp', 'nacht', 'pillamp', 'sterren'], ['Natuur en muggen', 'natuur', 'bos', 'muggen', 'mug', 'bomen', 'buiten', 'insecten', 'vakantie', 'regen', 'wandelen']]
  ],

  film: [
    { src: 'film1.mp4', titel: 'Het dikke konijn', bron: 'Big Buck Bunny', v: [
      ['Welke kleur hadden de bloemen waaraan het konijn snuffelde?', 'Wit met geel', 'Rood', 'Blauw', 'Oranje'],
      ['Welke kleur had de vlinder?', 'Roze', 'Groen', 'Geel', 'Zwart'],
      ['Wat raapte het konijn op uit het gras?', 'Een stuk fruit', 'Een bloem', 'Een steen', 'Een noot'] ] },
    { src: 'film2.mp4', titel: 'De pestkoppen', bron: 'Big Buck Bunny', v: [
      ['Wat hield het grijze diertje vast?', 'Een noot', 'Een appel', 'Een stok', 'Een bloem'],
      ['Hoeveel pestkoppen zag je samen?', '3', '2', '4', '5'],
      ['Wat groeide er links onderaan bij de boom?', 'Paddenstoelen', 'Rode tulpen', 'Aardbeien', 'Een cactus'] ] },
    { src: 'film3.mp4', titel: 'De vliegende eekhoorn', bron: 'Big Buck Bunny', v: [
      ['Welke kleur had de snavel van de vogel?', 'Oranje', 'Zwart', 'Wit', 'Blauw'],
      ['Wat viel er uit de boom?', 'Een stuk fruit', 'Een nest', 'De vogel', 'Een tak'],
      ['Waar belandde het fruit?', 'Op een scherpe stok', 'In het water', 'Op het konijn', 'In een nest'] ] },
    { src: 'film4.mp4', titel: 'De babydraak', bron: 'Sintel', v: [
      ['Achter welk dier zat het draakje aan?', 'Een kip', 'Een kat', 'Een muis', 'Een varken'],
      ['Welke kleur had het haar van het meisje?', 'Rood', 'Blond', 'Zwart', 'Blauw'],
      ['Waar zat het draakje op het einde?', 'Op een houten balk', 'In een ton', 'Op haar schouder', 'Onder een tafel'] ] }
  ],
  // foto's: [bestand, antwoord, ook goed...]  (staan in js/fotos.js)
  foto: window.FOTOS || []
};
