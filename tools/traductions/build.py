import json, sys, os, importlib.util
HERE = os.path.dirname(os.path.abspath(__file__))
entries = {}
for letter in 'abcdefghijklmnopqrstuvwxy':
    spec = importlib.util.spec_from_file_location(letter, f'{HERE}/{letter}.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    for line in getattr(m, letter.upper()).strip().split('\n'):
        parts = line.split('|')
        assert len(parts) == 4, line
        fr, *out = parts
        if fr in entries: assert True
        entries.setdefault(fr, out)

# Phrases à trous : (modèle, anglais, espagnol, arabe). $1, $2 reprennent les trous, traduits à leur tour.
P = r'(?:Pose|Filtre|Cadre|Caméra|Hauteur|Vitesse|Lumières|Couleur|Niveau|Monture|Ma tasse|Balancement|Tapis|Mon auto|Taille|Taille du manège|Taille des wagons|Taille de la bouée|Taille de la piste|Longueur du parcours|Longueur de la chenille|Hauteur du circuit|Étoiles à attraper|Relief|Pièges|Bâche|Virages|Train|Cabine|Arrêt au sommet|Jumelles|Jeu|Largage|Mon bras|Intensité|Couleur des lumières|Spectacle de nuit|Musique|Fêtes de saison|Goûter|Jouer|Forain|Film|Sensations|Piste|Espace|A|B|X|Y|E|R|T)'
models = [
  (r'^Vous donnez à manger à (.+)\.$', 'You feed $1.', 'Da de comer a $1.', 'تطعم $1.'),
  (r'^Vous brossez (.+)\.$', 'You brush $1.', 'Cepilla $1.', 'تمشّط $1.'),
  (r'^Vous caressez (.+)\.$', 'You pet $1.', 'Acaricia a $1.', 'تداعب $1.'),
  (r'^Vous appelez (.+)\.$', 'You call $1.', 'Llama a $1.', 'تنادي $1.'),
  (r'^Gâchettes : zoomer\. Stick droit : viser un lieu\. (.+?) : le choisir\. (.+?) : me situer\.$', 'Triggers: zoom. Right stick: aim at a place. $1: choose it. $2: find me.', 'Gatillos: acercar. Stick derecho: apuntar a un lugar. $1: elegirlo. $2: situarme.', 'الزناد: تكبير. العصا اليمنى: تصويب على مكان. $1: اختياره. $2: أين أنا.'),
  (r'^Défi : en (\d+) secondes, regardez les ballons pour les éclater\.$', 'Challenge: in $1 seconds, look at the balloons to pop them.', 'Desafío: en $1 segundos, mire los globos para reventarlos.', 'تحدٍّ: خلال $1 ثانية، انظر إلى البالونات لتفقعها.'),
  (r'^Défi terminé : (\d+) points de ballons\. C’est votre record !$', 'Challenge over: $1 balloon points. That is your record!', 'Desafío terminado: $1 puntos de globos. ¡Es su récord!', 'انتهى التحدي: $1 نقطة. هذا رقمك القياسي!'),
  (r'^Défi terminé : (\d+) points de ballons\. Votre record : (\d+)\.$', 'Challenge over: $1 balloon points. Your record: $2.', 'Desafío terminado: $1 puntos de globos. Su récord: $2.', 'انتهى التحدي: $1 نقطة. رقمك القياسي: $2.'),
  (r'^Canard trouvé en (\d+) secondes ! C’est votre record !$', 'Duck found in $1 seconds! That is your record!', '¡Pato encontrado en $1 segundos! ¡Es su récord!', 'وجدت البطة في $1 ثانية! هذا رقمك القياسي!'),
  (r'^Canard trouvé en (\d+) secondes ! Votre record : (\d+) s\.$', 'Duck found in $1 seconds! Your record: $2 s.', '¡Pato encontrado en $1 segundos! Su récord: $2 s.', 'وجدت البطة في $1 ثانية! رقمك القياسي: $2 ث.'),
  (r'^Ballons : (\d+) points\. Encore (\d+) s\.$', 'Balloons: $1 points. $2 s left.', 'Globos: $1 puntos. Quedan $2 s.', 'البالونات: $1 نقطة. بقي $2 ث.'),
  (r'^Canard doré : (.+)\.$', 'Golden duck: $1.', 'Pato dorado: $1.', 'البطة الذهبية: $1.'),
  (r'^À la sortie de l’eau : (.+)\.$', 'Once out of the water: $1.', 'Al salir del agua: $1.', 'عند الخروج من الماء: $1.'),
  (r'^But ! (\d+) à (\d+)\.$', 'Goal! $1-$2.', '¡Gol! $1 a $2.', 'هدف! $1 مقابل $2.'),
  (r'^(.+)\. Activé\.$', '$1. On.', '$1. Activado.', '$1. مفعّل.'),
  (r'^(.+)\. Désactivé\.$', '$1. Off.', '$1. Desactivado.', '$1. غير مفعّل.'),
  (r'^Reprendre : (.+)$', 'Resume: $1', 'Reanudar: $1', 'استئناف: $1'),
  (r'^Joueur (\d+)$', 'Player $1', 'Jugador $1', 'اللاعب $1'),
  (r'^Joueur (\d+) : (.+)$', 'Player $1: $2', 'Jugador $1: $2', 'اللاعب $1: $2'),
  (r'^du joueur (\d+)$', 'of player $1', 'del jugador $1', 'للاعب $1'),
  (r'^le joueur (\d+)$', 'player $1', 'al jugador $1', 'اللاعب $1'),
  (r'^avec le joueur (\d+)$', 'with player $1', 'con el jugador $1', 'مع اللاعب $1'),
  (r'^Joueur (\d+) a rejoint le joueur (\d+)\.$', 'Player $1 joined player $2.', 'El jugador $1 se reunió con el jugador $2.', 'انضم اللاعب $1 إلى اللاعب $2.'),
  (r'^Le joueur (\d+) monte (à côté|en tandem)\. (.+?) : prendre le volant\.$', 'Player $1 gets on $2. $3: take the wheel.', 'El jugador $1 sube $2. $3: tomar el volante.', 'ركب اللاعب $1 $2. $3: تولّي المقود.'),
  (r'^Le joueur (\d+) prend le volant\.$', 'Player $1 takes the wheel.', 'El jugador $1 toma el volante.', 'تولّى اللاعب $1 المقود.'),
  (r'^Le joueur (\d+) est à bord : vous conduisez pour deux\.$', 'Player $1 is on board: you drive for two.', 'El jugador $1 está a bordo: conduce por dos.', 'اللاعب $1 على متن المركبة: أنت تقود لشخصين.'),
  (r'^Le manège attend le joueur (\d+)\. (.+?) : partir sans attendre\.$', 'The ride is waiting for player $1. $2: leave without waiting.', 'La atracción espera al jugador $1. $2: salir sin esperar.', 'اللعبة تنتظر اللاعب $1. $2: الانطلاق دون انتظار.'),
  (r'^Le joueur (\d+) mène la promenade\. Joueur (\d+) : (.+?) pour lâcher la main\.$', 'Player $1 leads the stroll. Player $2: $3 to let go.', 'El jugador $1 guía el paseo. Jugador $2: $3 para soltar la mano.', 'اللاعب $1 يقود التنزه. اللاعب $2: $3 لترك اليد.'),
  (r'^Suivez les flèches roses : (.+)\.$', 'Follow the pink arrows: $1.', 'Siga las flechas rosas: $1.', 'اتبع الأسهم الوردية: $1.'),
  (r'^Visez avec le stick · (.+?) valider · (.+?) retour$', 'Aim with the stick · $1 confirm · $2 back', 'Apunte con el stick · $1 aceptar · $2 volver', 'وجّه بالعصا · $1 للتأكيد · $2 للعودة'),
  (r'^Le trajet continue tant que vous n’avez pas choisi votre prochain (parcours|voyage)\.$', 'The journey goes on until you choose your next one.', 'El trayecto continúa hasta que elija el siguiente.', 'تستمر الرحلة إلى أن تختار التالية.'),
  (r'^Vous avez pêché (.+?)( \+ .+)?$', 'You caught $1$2', 'Ha pescado $1$2', 'اصطدت $1$2'),
  (r'^Course gagnée avec (\d+) mètres d’avance(.*)$', 'Race won by $1 metres$2', 'Carrera ganada por $1 metros$2', 'فزت بالسباق بفارق $1 متراً$2'),
  (r'^Le rival l’emporte de (\d+) mètres\. Revanche dans les options du trajet\.$', 'The rival wins by $1 metres. Rematch in the journey options.', 'El rival gana por $1 metros. Revancha en las opciones del trayecto.', 'فاز المنافس بفارق $1 متراً. أعد السباق من خيارات الرحلة.'),
  (r'^Lanternes (\d+)  ·  Poissons (\d+)  ·  Canards (\d+)$', 'Lanterns $1  ·  Fish $2  ·  Ducks $3', 'Farolillos $1  ·  Peces $2  ·  Patos $3', 'الفوانيس $1  ·  الأسماك $2  ·  البط $3'),
  (r'^Lanternes (\d+)  ·  Poissons (\d+)  ·  Canards (\d+)  ·  Vous menez de (\d+) m$', 'Lanterns $1  ·  Fish $2  ·  Ducks $3  ·  You lead by $4 m', 'Farolillos $1  ·  Peces $2  ·  Patos $3  ·  Va $4 m por delante', 'الفوانيس $1  ·  الأسماك $2  ·  البط $3  ·  أنت متقدم بـ $4 م'),
  (r'^Lanternes (\d+)  ·  Poissons (\d+)  ·  Canards (\d+)  ·  Le rival mène de (\d+) m$', 'Lanterns $1  ·  Fish $2  ·  Ducks $3  ·  Rival leads by $4 m', 'Farolillos $1  ·  Peces $2  ·  Patos $3  ·  El rival va $4 m por delante', 'الفوانيس $1  ·  الأسماك $2  ·  البط $3  ·  المنافس متقدم بـ $4 م'),
  (r'^Vous jouez depuis (\d+) minutes\. Une petite pause \?$', 'You have been playing for $1 minutes. A short break?', 'Lleva $1 minutos jugando. ¿Una pequeña pausa?', 'أنت تلعب منذ $1 دقيقة. استراحة قصيرة؟'),
  (r'^Relais de cette séance : (.+)$', 'Turns this session: $1', 'Relevos de esta sesión: $1', 'أدوار هذه الجلسة: $1'),
  (r'^Journal tenu depuis le (.+)\.$', 'Journal kept since $1.', 'Diario desde el $1.', 'السجل منذ $1.'),
  (r'^(\d+) points \(série de (\d+)\)$', '$1 points (streak of $2)', '$1 puntos (serie de $2)', '$1 نقطة (سلسلة $2)'),
  (r'^Au tour de : (.+?)\. La partie continue là où elle en était\.$', 'Now playing: $1. The game carries on where it was.', 'Turno de: $1. La partida sigue donde estaba.', 'دور: $1. تستمر اللعبة من حيث توقفت.'),
  (r'^Haut et bas avec le manche pour grimper (.+?)\. (.+?) : lâcher\.$', 'Push up and down on the stick to climb $1. $2: let go.', 'Arriba y abajo con el stick para trepar $1. $2: soltar.', 'حرّك العصا للأعلى والأسفل لتسلّق $1. $2: للإفلات.'),
  (r'^Lancer de (\d+) mètres$', '$1-metre throw', 'Lanzamiento de $1 metros', 'رمية لمسافة $1 متراً'),
  (r'^(.+?) vous rejoint ! Ouvrez la roue des gestes pour lui donner la main\.$', '$1 joins you! Open the gesture wheel to hold hands.', '¡$1 se une a usted! Abra la rueda de gestos para darle la mano.', 'انضم إليك $1! افتح عجلة الإيماءات لمدّ يدك.'),
  (r'^(.+?) vous salue et s’en va\.$', '$1 waves goodbye and leaves.', '$1 se despide y se va.', 'يودّعك $1 ويغادر.'),
  (r'^Main dans la main avec (.+)\.$', 'Hand in hand with $1.', 'De la mano con $1.', 'يداً بيد مع $1.'),
  (r'^Maintenez (.+?) en avançant\.$', 'Hold $1 while moving.', 'Mantenga $1 al avanzar.', 'اضغط مطولاً $1 أثناء التقدم.'),
  (r'^Appuyez sur (.+?)\.$', 'Press $1.', 'Pulse $1.', 'اضغط $1.'),
  (r'^Un appui court sur (.+?)\.$', 'A short press on $1.', 'Una pulsación corta de $1.', 'ضغطة قصيرة على $1.'),
  (r'^Maintenez (.+?), visez avec le stick, puis relâchez\.$', 'Hold $1, aim with the stick, then release.', 'Mantenga $1, apunte con el stick y suelte.', 'اضغط مطولاً $1 ووجّه بالعصا ثم أفلت.'),
  (r'^Maintenez (.+?) pour courir\.$', 'Hold $1 to run.', 'Mantenga $1 para correr.', 'اضغط مطولاً $1 للجري.'),
  (r'^Un appui court sur (.+?) change de véhicule\.$', 'A short press on $1 changes vehicle.', 'Una pulsación corta de $1 cambia de vehículo.', 'ضغطة قصيرة على $1 تغيّر المركبة.'),
  (r'^Maintenez (.+?) : la roue des gestes s’ouvre\.$', 'Hold $1: the gesture wheel opens.', 'Mantenga $1: se abre la rueda de gestos.', 'اضغط مطولاً $1: تُفتح عجلة الإيماءات.'),
  (r'^En virage, maintenez (.+?) : frein à main et dérapage\.$', 'In a bend, hold $1: handbrake and drift.', 'En una curva, mantenga $1: freno de mano y derrape.', 'في المنعطف اضغط مطولاً $1: فرامل يد وانزلاق.'),
  (r'^Dérapage ([\d,]+) s$', 'Drift $1 s', 'Derrape $1 s', 'انزلاق $1 ث'),
  (rf'^({P}) : (.+)$', '$1: $2', '$1: $2', '$1: $2'),
  (r'^(\d+) jetons$', '$1 tokens', '$1 fichas', '$1 قطعة'),
  (r'^(\d+) voyages$', '$1 journeys', '$1 viajes', '$1 رحلة'),
  (r'^(\d+) balades$', '$1 rides', '$1 paseos', '$1 جولة'),
  (r'^(\d+) allures$', '$1 ways to move', '$1 formas de moverse', '$1 وسائل للتنقل'),
  (r'^(\d+) pistes$', '$1 tracks', '$1 pistas', '$1 مسارات'),
  (r'^(\d+) jeux$', '$1 games', '$1 juegos', '$1 ألعاب'),
  (r'^(\d+) spectacles$', '$1 shows', '$1 espectáculos', '$1 عرضاً'),
  (r'^([\d\s\u202f\u00a0]+) dominos$', '$1 dominoes', '$1 fichas', '$1 قطعة دومينو'),
  (r'^(\d+) géants$', '$1 giants', '$1 gigantes', '$1 عملاقاً'),
  (r'^(\d+) pts$', '$1 pts', '$1 pts', '$1 نقطة'),
  (r'^(.+) : couleur (\d+)$', '$1: colour $2', '$1: color $2', '$1: اللون $2'),
  (r'^Aujourd’hui : (.+?)\. (.+)$', 'Today: $1. $2', 'Hoy: $1. $2', 'اليوم: $1. $2'),
  (r'^Votre ticket de tombola : (\d+)\.$', 'Your raffle ticket: $1.', 'Su boleto de la rifa: $1.', 'تذكرة السحب: $1.'),
  (r'^Votre ticket de tombola porte le numéro (\d+)\.$', 'Your raffle ticket is number $1.', 'Su boleto de la rifa lleva el número $1.', 'رقم تذكرة السحب لديك هو $1.'),
  (r'^Prochain à (.+) · toucher pour lancer maintenant$', 'Next at $1 · tap to start now', 'Próximo a las $1 · tocar para empezar ya', 'التالي عند $1 · المس للبدء الآن'),
  (r'^À (.+) · toucher pour lancer$', 'At $1 · tap to start', 'A las $1 · tocar para empezar', 'عند $1 · المس للبدء'),
  (r'^Vous avez découvert (\d+) expériences sur (\d+)\. Touchez-en une : Tourbi vous y conduit\.$', 'You have discovered $1 of $2 experiences. Tap one: Tourbi will take you there.', 'Ha descubierto $1 de $2 experiencias. Toque una: Tourbi le lleva.', 'اكتشفت $1 من أصل $2 تجربة. المس إحداها وسيأخذك توربي إليها.'),
  (r'^✓ (.+)$', '✓ $1', '✓ $1', '✓ $1'),
  (r'^La légende · (\d+)/(\d+)$', 'The legend · $1/$2', 'La leyenda · $1/$2', 'الأسطورة · $1/$2'),
  (r'^(\d+) médaillons sur (\d+)$', '$1 of $2 medallions', '$1 de $2 medallones', '$1 من $2 ميداليات'),
  (r'^Aller trouver (.+)$', 'Go and find $1', 'Ir a buscar a $1', 'اذهب إلى $1'),
  (r'^(.+) \((\d+)/(\d+)\)$', '$1 ($2/$3)', '$1 ($2/$3)', '$1 ($2/$3)'),
  (r'^Vous avez (\d+) jetons\. Ils se gagnent aux stands, aux bornes, dans les coffres et aux spectacles\.$', 'You have $1 tokens. Win them at the stalls, on the arcade machines, in chests and at shows.', 'Tiene $1 fichas. Se ganan en las casetas, en las máquinas, en los cofres y en los espectáculos.', 'لديك $1 قطعة. تكسبها في الأكشاك وآلات الألعاب والصناديق والعروض.'),
  (r'^Vous avez (\d+) jetons$', 'You have $1 tokens', 'Tiene $1 fichas', 'لديك $1 قطعة'),
  (r'^(\d+) jetons · elle rejoint l’étagère des stands$', '$1 tokens · it joins the prize shelf', '$1 fichas · va al estante de premios', '$1 قطعة · تنضم إلى رف الجوائز'),
  (r'^Score : (\d+) · (\d+) s$', 'Score: $1 · $2 s', 'Puntuación: $1 · $2 s', 'النقاط: $1 · $2 ث'),
  (r'^Score : (\d+)$', 'Score: $1', 'Puntuación: $1', 'النقاط: $1'),
  (r'^(.+[.!?…]) ([\d\s\u202f\u00a0]+) dominos\.$', '$1 $2 dominoes.', '$1 $2 fichas.', '$1 $2 قطعة.'),
  (r'^Vous : (.+?) · en tête : (.+)$', 'You: $1 · leader: $2', 'Usted: $1 · en cabeza: $2', 'أنت: $1 · المتصدر: $2'),
  (r'^Pas encore essayé · en tête : (.+)$', 'Not tried yet · leader: $1', 'Aún sin probar · en cabeza: $1', 'لم تُجرَّب بعد · المتصدر: $1'),
  (r'^Vous : (.+)$', 'You: $1', 'Usted: $1', 'أنت: $1'),
  (r'^(\d+) points$', '$1 points', '$1 puntos', '$1 نقطة'),
  (r'^Monter : (.+)$', 'Get on: $1', 'Subir: $1', 'اركب: $1'),
  (r'^Applaudir (.+)$', 'Applaud $1', 'Aplaudir a $1', 'صفّق لـ $1'),
  (r'^Caresser (.+)$', 'Pet $1', 'Acariciar a $1', 'داعب $1'),
  (r'^Parler à (.+)$', 'Talk to $1', 'Hablar con $1', 'تحدّث إلى $1'),
]
# Les phrases à trous ajoutées avec la série p.
for letter in 'p':
    spec = importlib.util.spec_from_file_location('m' + letter, f'{HERE}/{letter}.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    models = m.MODELS_P + models
# La série q : ses phrases à trous passent après les modèles précis, pour ne rien leur voler.
_q = importlib.util.spec_from_file_location('qm', f'{HERE}/q.py'); _r = importlib.util.module_from_spec(_q); _q.loader.exec_module(_r)
models = models + _r.MODELS_Q
_s = importlib.util.spec_from_file_location('rm', f'{HERE}/r.py'); _t = importlib.util.module_from_spec(_s); _s.loader.exec_module(_t)
models = models + _t.MODELS_R
_u = importlib.util.spec_from_file_location('sm', f'{HERE}/s.py'); _v = importlib.util.module_from_spec(_u); _u.loader.exec_module(_v)
models = models + _v.MODELS_S
_j = importlib.util.spec_from_file_location('jm', f'{HERE}/j.py'); _m = importlib.util.module_from_spec(_j); _j.loader.exec_module(_m)
# Les deux modèles très généraux passent en dernier, pour ne rien voler aux modèles précis.
_k = importlib.util.spec_from_file_location('km', f'{HERE}/k.py'); _n = importlib.util.module_from_spec(_k); _k.loader.exec_module(_n)
# Les modèles les plus généraux des aventures ferment la marche.
models = _m.JM[:-2] + _n.KM[:-6] + models + _n.KM[-6:] + _m.JM[-2:]
# Les gestes à deux et les passants passent avant les modèles généraux.
_tt = importlib.util.spec_from_file_location('tm', f'{HERE}/t.py'); _tm = importlib.util.module_from_spec(_tt); _tt.loader.exec_module(_tm)
models = _tm.MODELS_T + models
# La série u : tailles géantes, vagues et stands.
_uu = importlib.util.spec_from_file_location('um', f'{HERE}/u.py'); _um = importlib.util.module_from_spec(_uu); _uu.loader.exec_module(_um)
models = _um.MODELS_U + models
# La série v : plage, comptoirs, volley et concours ; la règle du point final ferme la liste.
_vv = importlib.util.spec_from_file_location('vm', f'{HERE}/v.py'); _vm = importlib.util.module_from_spec(_vv); _vv.loader.exec_module(_vm)
models = _vm.MODELS_V + models + _vm.MODELS_V_END
# La série w : neiges, plage, skatepark, constellations et forêt des cimes.
_ww = importlib.util.spec_from_file_location('wm', f'{HERE}/w.py'); _wm = importlib.util.module_from_spec(_ww); _ww.loader.exec_module(_wm)
models = _wm.MODELS_W + models
# La série x : le château.
_xx = importlib.util.spec_from_file_location('xm', f'{HERE}/x.py'); _xm = importlib.util.module_from_spec(_xx); _xx.loader.exec_module(_xm)
models = _xm.MODELS_X + models
# La série y : l'avalanche et les cinquante propositions.
_yy = importlib.util.spec_from_file_location('ym', f'{HERE}/y.py'); _ym = importlib.util.module_from_spec(_yy); _yy.loader.exec_module(_ym)
models = _ym.MODELS_Y + models
js = ['// Les traductions (125) : chaque phrase française, puis l’anglais, l’espagnol et l’arabe.', '// Fichier établi à partir des textes affichés par le jeu ; une phrase absente reste en français.', 'export const DICTIONNAIRE = {']
for fr, out in entries.items():
    js.append(f'  {json.dumps(fr, ensure_ascii=False)}: {json.dumps(out, ensure_ascii=False)},')
js += ['};', '', '// Les phrases à trous : $1 et $2 reprennent les parties variables, traduites à leur tour.', 'export const MODELES = [']
for pattern, *out in models:
    js.append(f'  [/{pattern.replace("/", chr(92) + "/")}/, {json.dumps(out, ensure_ascii=False)}],')
js += ['];', '']
open(os.path.join(HERE, '..', '..', 'js', 'fete', 'langues-data.js'), 'w', encoding='utf-8').write('\n'.join(js))
print(len(entries), 'phrases,', len(models), 'modèles')
