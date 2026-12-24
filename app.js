(() => {
  'use strict';

  const CAMS = window.NHE_CAMS || [];
  const PARTNERS = window.NHE_PARTNERS || [];
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const REFRESH_MS = 60 * 1000;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ── i18n ────────────────────────────────────────────────
  const T = {
    el: {
      'nav.cams': 'Κάμερες', 'nav.regions': 'Περιοχές', 'nav.map': 'Χάρτης', 'nav.weather': 'Καιρός', 'nav.about': 'Η ομάδα', 'nav.contact': 'Επικοινωνία', 'nav.gallery': 'Συλλογή', 'nav.news': 'Τα νέα μας',
      'news.eyebrow': 'Τα νέα μας', 'news.title1': 'Τι ετοιμάζουμε', 'news.title2': 'στο δίκτυο', 'news.soon': 'Ανακοίνωση',
      'news.1': 'Σύντομα αναβάθμιση της κάμεράς μας στο Λιτόχωρο, με την μοναδική θέα στο φαράγγι του Ενιπέα και την κορυφογραμμή του Ολύμπου!',
      'news.2': 'Η νέα κάμερά μας στο Λιτόχωρο είναι πλέον ζωντανά! Απολαύστε τη μοναδική θέα στο φαράγγι του Ενιπέα με zoom και την κορυφογραμμή του Ολύμπου!',
      'news.4': 'Νέα κάμερα στο δίκτυό μας: η Πλατεία Λιτοχώρου είναι πλέον ζωντανά! Δείτε live την καρδιά του Λιτοχώρου, στους πρόποδες του Ολύμπου.', 'news.4cta': 'Δες την κάμερα',
      'news.3': 'Ανανεώθηκε και η κάμερά μας στο Νεστόριο, με νέα ζωντανή μετάδοση!',
      'gal.eyebrow': 'Συλλογή', 'gal.title1': 'Στιγμές', 'gal.title2': 'από τις κάμερές μας',
      'gal.text': 'Χιόνια, καταιγίδες, κεραυνοί, ουράνια τόξα και ανατολές που έπιασαν οι κάμερες του δικτύου. Διάλεξε χρονιά και πάτησε μια φωτογραφία για να τη δεις σε όλη την οθόνη.',
      'gal.photos': 'φωτογραφίες', 'gal.live': 'Δες την κάμερα ζωντανά', 'gal.close': 'Κλείσιμο',
      'gal.tag.snow': 'Χιόνι', 'gal.tag.storm': 'Καταιγίδα', 'gal.tag.sunrise': 'Ανατολή', 'gal.tag.rainbow': 'Ουράνιο τόξο', 'gal.tag.lightning': 'Κεραυνός', 'gal.tag.sunset': 'Ηλιοβασίλεμα', 'gal.tag.clouds': 'Σύννεφα', 'gal.tag.shelf': 'Shelf cloud',
      'hero.kicker': 'ζωντανές κάμερες · Βόρεια Ελλάδα',
      'hero.t1': 'Τα μάτια', 'hero.t2': 'της Βόρειας Ελλάδας',
      'hero.lead': 'Live κάμερες Ελλάδας από τις Πρέσπες ως τον Έβρο, από τον Όλυμπο ως τη Χαλκιδική. Δες τον καιρό όπως είναι αυτή τη στιγμή, δωρεάν, 24 ώρες το 24ωρο.',
      'hero.cta': 'Όλες οι κάμερες', 'hero.open': 'Κοινοποίηση',
      'qr.site': 'ζωντανές κάμερες · Βόρεια Ελλάδα', 'qr.scan': 'Σκάναρε με την κάμερα του κινητού', 'qr.share': 'Κοινοποίηση', 'qr.copy': 'Αντιγραφή', 'qr.copied': 'Αντιγράφηκε',
      'shot.btn': 'Φωτογραφία', 'shot.title': 'Η φωτογραφία σου', 'shot.wait': 'Τραβάμε τη φωτογραφία…', 'shot.save': 'Αποθήκευση', 'shot.hint': 'Ή πάτησε παρατεταμένα την εικόνα για αποθήκευση.', 'shot.hintIos': 'Στο μενού που ανοίγει πάτησε «Αποθήκευση εικόνας».', 'shot.saved': 'Αποθηκεύτηκε στις Λήψεις', 'shot.still': 'Από την τελευταία εικόνα της κάμερας.', 'shot.fail': 'Δεν ήταν δυνατή η λήψη φωτογραφίας τώρα.',
      'stats.cams': 'κάμερες σε λειτουργία', 'stats.regions': 'περιφέρειες, από τις Πρέσπες ως τον Έβρο',
      'stats.olympus': 'μέτρα, ο Μύτικας που βλέπουμε κάθε μέρα', 'stats.since': 'η χρονιά που ξεκινήσαμε',
      'cams.eyebrow': 'Το δίκτυο', 'cams.title1': 'Οι κάμερές', 'cams.title2': 'μας', 'cams.search': 'Αναζήτηση τοποθεσίας…',
      'cams.empty': 'Δεν βρέθηκε κάμερα με αυτό το όνομα.', 'cams.refresh': 'Οι εικόνες ανανεώνονται αυτόματα κάθε λεπτό.',
      'cams.updated': 'Τελευταία ανανέωση',
      'region.all': 'Όλες', 'region.west': 'Δυτική Μακεδονία', 'region.central': 'Κεντρική Μακεδονία',
      'region.east': 'Αν. Μακεδονία & Θράκη', 'region.live': 'Ζωντανό βίντεο', 'region.fav': 'Αγαπημένα',
      'fav.add': 'Προσθήκη στα αγαπημένα', 'fav.remove': 'Αφαίρεση από τα αγαπημένα', 'fav.added': 'Προστέθηκε στα αγαπημένα ★', 'fav.removed': 'Αφαιρέθηκε από τα αγαπημένα',
      'regions.eyebrow': 'Ταξίδι στον Βορρά', 'regions.title1': 'Τρεις περιφέρειες,', 'regions.title2': 'ένας ουρανός',
      'regions.cams': 'κάμερες', 'regions.go': 'Δες τις κάμερες',
      'rw.text': 'Λίμνες και βουνά: οι Πρέσπες, η Ορεστιάδα της Καστοριάς, ο Γράμμος, η Φλώρινα με τα χιόνια της και η λίμνη Πολυφύτου.',
      'rc.text': 'Ο Όλυμπος από τέσσερις μεριές, ο Θερμαϊκός, η Θεσσαλονίκη, η Κερκίνη, το Καϊμάκτσαλαν και οι θάλασσες της Χαλκιδικής.',
      're.text': 'Η Θράκη ως τα σύνορα: ο φάρος και το λιμάνι της Αλεξανδρούπολης, το Σουφλί του μεταξιού και τα Δίκαια του Έβρου.',
      'map.eyebrow': 'Πού βρίσκονται', 'map.title1': 'Ο χάρτης', 'map.title2': 'των καμερών',
      'map.text': 'Κάθε σημείο στον χάρτη είναι μια κάμερα του δικτύου και η φωτεινή ακτίνα δείχνει πού κοιτάζει. Πάτησε πάνω του για να τη δεις ζωντανά.',
      'map.load': 'Φόρτωση χάρτη', 'map.records': 'Ξεχωριστά σημεία του δικτύου',
      'map.loading': 'Φόρτωση χάρτη…', 'map.hint': 'Πάτησε μια κουκκίδα για να ανοίξεις την κάμερα.',
      'map.hintTouch': 'Πάτησε τον χάρτη για να τον μετακινήσεις, ή μια κουκκίδα για να ανοίξεις την κάμερα.',
      'nav.propose': 'Προσθήκη κάμερας', 'pr.title1': 'Μια κάμερα', 'pr.title2': 'στον τόπο σου;', 'pr.lead': 'Στείλτε μας την πρότασή σας για να εγκαταστήσουμε κάμερα στην περιοχή σας, κατόπιν αξιολόγησης.', 'pr.ad': 'Η επιχείρηση ή το κατάστημα που φιλοξενεί την κάμερα διαφημίζεται στην ιστοσελίδα μας: με το όνομα και τον σύνδεσμό του στη σελίδα της κάμερας και πάνω στην εικόνα.', 'pr.name': 'Ονοματεπώνυμο', 'pr.phone': 'Τηλέφωνο', 'pr.email': 'Email', 'pr.biz': 'Επιχείρηση / κατάστημα (αν υπάρχει)', 'pr.place': 'Τοποθεσία (χωριό, πόλη)', 'pr.msg': 'Τι θα βλέπει η κάμερα; Γράψτε μας λίγα λόγια', 'pr.send': 'Αποστολή πρότασης', 'pr.sending': 'Αποστολή…', 'pr.ok': 'Ευχαριστούμε! Λάβαμε την πρότασή σας και θα επικοινωνήσουμε σύντομα μαζί σας.', 'pr.fail': 'Κάτι πήγε στραβά. Δοκιμάστε ξανά ή στείλτε μας email στο', 'pr.need': 'Συμπληρώστε όνομα, τοποθεσία και τηλέφωνο ή email.',
      'map.3d': 'Ο Όλυμπος σε 3D', 'map.3dSub': 'Πέτα γύρω από το βουνό και δες τις κάμερες πάνω του', 'map.wx.radar': 'Ραντάρ βροχής', 'map.wx.bolt': 'Κεραυνοί', 'map.wx.none': 'Δεν φορτώνει τώρα', 'map.wx.live': 'ζωντανά', 'map.wx.snow': 'Χιόνι', 'map.wx.st': 'Μετ. σταθμοί', 'map.wx.nosnow': 'πουθενά', 'map.wx.cm': 'εκ.', 'map.wx.snowing': 'χιονίζει', 'map.st.more': 'Όλες οι μετρήσεις στο Weathercloud', 'map.st.own': 'Σταθμός του δικτύου',
      'map.style.sat': 'Δορυφόρος', 'map.style.topo': 'Ανάγλυφο', 'map.style.dark': 'Σκούρος',
      'map.open': 'Άνοιγμα κάμερας', 'map.fail': 'Ο χάρτης δεν φόρτωσε. Άνοιξέ τον στο Google Maps',
      'rec.high': 'Η ψηλότερη', 'rec.first': 'Η πρώτη', 'rec.west': 'Η δυτικότερη', 'rec.east': 'Η ανατολικότερη', 'rec.north': 'Η βορειότερη',
      'rec.olympus': 'Ο Όλυμπος', 'rec.city': 'Η μεγαλύτερη πόλη',
      'weather.eyebrow': 'Πρόγνωση', 'weather.title1': 'Βροχή, άνεμος', 'weather.title2': 'και θερμοκρασία',
      'weather.text': 'Ο ζωντανός χάρτης του Windy με το μοντέλο ECMWF. Άλλαξε επίπεδο από το μενού του χάρτη.',
      'weather.load': 'Φόρτωση χάρτη καιρού',
      'moon.eyebrow': 'Η Σελήνη τώρα', 'moon.illum': 'φωτισμένη', 'moon.age': 'ηλικία', 'moon.days': 'ημ.',
      'moon.next': 'Επόμενες φάσεις · ώρα Ελλάδας',
      'moon.0': 'Νέα Σελήνη', 'moon.1': 'Αύξων μηνίσκος', 'moon.2': 'Πρώτο τέταρτο', 'moon.3': 'Αύξουσα αμφίκυρτη',
      'moon.4': 'Πανσέληνος', 'moon.5': 'Φθίνουσα αμφίκυρτη', 'moon.6': 'Τελευταίο τέταρτο', 'moon.7': 'Φθίνων μηνίσκος',
      'about.eyebrow': 'Η ιστορία μας', 'about.title1': 'Τρεις φίλοι,', 'about.title2': 'μία ιδέα',
      'about.p1': 'Τον Μάρτιο του 2020, τρεις φίλοι από τρεις διαφορετικούς επαγγελματικούς κόσμους συνέλαβαν την ιδέα της δημιουργίας ενός ενημερωτικού account στο Facebook, με στόχο τη δωρεάν και live ενημέρωση αγροτών, τουριστών και κάθε άλλου ενδιαφερόμενου για τις μετεωρολογικές συνθήκες στη Βόρεια Ελλάδα σε πραγματικό χρόνο.',
      'about.p2': 'Με γνώμονα την πρόθεσή τους να στηρίξουν, στο μέτρο που τους αναλογεί, την αγροτική παραγωγή, αλλά και να διευκολύνουν τις τουριστικές εισροές στη χώρα, ξεκίνησαν στις 15 Ιουνίου του 2022 το «northellas.eyes»: ένα δίκτυο μετεωρολογικών καμερών που εντάσσονται σταδιακά και δίνουν live εικόνα για τον καιρό σε διάφορες περιοχές της Βόρειας Ελλάδας.',
      'about.p3': 'Η πρώτη κάμερα εγκαταστάθηκε στις 28 Απριλίου 2020 στη Λητή Θεσσαλονίκης και έπαιξε live σε φιλικό site .... Σήμερα το δίκτυο αριθμεί 30 κάμερες. Οι κάμερες αποτελούν μέρος του ευρύτερου δικτύου meteolive.gr, με διαχειριστή τον Χρήστο Δημητρούλη.',
      'pillar.1t': 'Για τους αγρότες', 'pillar.1': 'Ο καιρός στο χωράφι, πριν βγεις από το σπίτι.',
      'pillar.2t': 'Για τους ταξιδιώτες', 'pillar.2': 'Χιόνι στο βουνό ή ήλιος στη θάλασσα; Δες πριν φύγεις.',
      'pillar.3t': 'Δωρεάν, πάντα', 'pillar.3': 'Χωρίς συνδρομές και χωρίς διαφημίσεις στην εικόνα.',
      'tl.1': 'Τοποθετήθηκαν οι κάμερες στη Λητή και στην Περίσταση.',
      'tl.2': 'Τοποθετήθηκε η κάμερα στον Ναυτικό Όμιλο Κατερίνης.',
      'tl.3': 'Τοποθετήθηκαν τα Δίκαια Έβρου.',
      'tl.4': 'Τοποθετήθηκαν οι κάμερες στα Φωτεινά Πιερίας και στη Λίμνη Κερκίνη Σερρών.',
      'tl.5': 'Τοποθετήθηκε η κάμερα στο Δερβένι Θεσσαλονίκης.',
      'tl.6': 'Τοποθετήθηκε η κάμερα στο Σουφλί Έβρου.',
      'tl.7': 'Τοποθετήθηκε η κάμερα στο Κάστρο Πλαταμώνα.',
      'tl.8': 'Τοποθετήθηκε η κάμερα στη Νεράιδα Κοζάνης.',
      'tl.9': 'Τοποθετήθηκε η κάμερα στον Νέο Παντελεήμονα.',
      'tl.10': 'Τοποθετήθηκε η κάμερα στον Μακρύγιαλο Πιερίας.',
      'tl.11': 'Τοποθετήθηκε η κάμερα στον Ναυτικό Όμιλο Θεσσαλονίκης.',
      'tl.12': 'Τοποθετήθηκε η κάμερα στο Ξινό Νερό Φλώρινας.',
      'tl.13': 'Τοποθετήθηκε η κάμερα στη λίμνη της Καστοριάς.',
      'tl.14': 'Τοποθετήθηκε η κάμερα στη Φλώρινα (ποταμός Σακουλέβας) και στο Νυμφαίο.',
      'tl.15': 'Τοποθετήθηκε η κάμερα στους Ψαράδες Πρεσπών.',
      'tl.16': 'Τοποθετήθηκαν οι κάμερες στην Αλεξανδρούπολη και στους Νέους Πόρους Πιερίας.',
      'tl.17': 'Τοποθετήθηκε η κάμερα στη Νάουσα Ημαθίας.',
      'tl.18': 'Τοποθετήθηκε η κάμερα στην Άφυτο Χαλκιδικής.',
      'tl.19': 'Τοποθετήθηκε η κάμερα στο Παλαιοχώρι Χαλκιδικής.',
      'tl.20': 'Τοποθετήθηκε η κάμερα στην Ουρανούπολη Χαλκιδικής.',
      'tl.21': 'Τοποθετήθηκε η κάμερα στον Παλιό Άγιο Αθανάσιο.',
      'tl.22': 'Νέα τοποθεσία για την κάμερα στο Σουφλί Έβρου.',
      'tl.23': 'Τοποθετήθηκε η κάμερα στο Νεστόριο Καστοριάς.',
      'tl.24': 'Τοποθετήθηκε η κάμερα στο Λιτόχωρο (Φαράγγι Ενιπέα).',
      'tl.25': 'Νέα τοποθεσία για την κάμερα στη Φλώρινα.',
      'tl.26': 'Τοποθετήθηκε η κάμερα στην Καστανιά Σερβίων.',
      'tl.27': 'Τοποθετήθηκε η κάμερα στο Ντολτσό Καστοριάς.',
      'tl.28': 'Τοποθετήθηκε η κάμερα στην Πλατεία Ελευθερίας στο Λιτόχωρο.',
      'tl.nextT': 'Συνεχίζεται…', 'tl.next': 'Η επόμενη κάμερα μπορεί να είναι στο δικό σου μέρος.',
      'hosts.eyebrow': 'Ευχαριστούμε', 'hosts.title1': 'Φιλοξενούν', 'hosts.title2': 'τις κάμερές μας',
      'hosts.text': 'Κάθε κάμερα υπάρχει χάρη σε έναν άνθρωπο ή μια επιχείρηση που της έδωσε μια θέση με θέα.',
      'hosts.cta': 'Θέλεις κάμερα στο κατάλυμα ή στην επιχείρησή σου;', 'hosts.ctaLink': 'Στείλε μας μήνυμα',
      'contact.eyebrow': 'Επικοινωνία', 'contact.title1': 'Μείνε', 'contact.title2': 'συνδεδεμένος',
      'contact.text': 'Καθημερινά στιγμιότυπα, χιόνια, καταιγίδες και ηλιοβασιλέματα από όλη τη Βόρεια Ελλάδα. Για συνεργασίες, νέες κάμερες ή οτιδήποτε άλλο, γράψε μας στα social.',
      'contact.group': 'Ομάδα Facebook', 'contact.groupSub': 'Μοιράσου τις φωτογραφίες σου',
      'xmas.greet': 'Καλά Χριστούγεννα & Καλή Χρονιά!', 'xmas.foot': 'Καλές γιορτές από την ομάδα του Northellas.eyes! 🎄',
      'footer.tag': 'Δωρεάν ενημέρωση για τις μετεωρολογικές συνθήκες στη Βόρεια Ελλάδα με live κάμερες.',
      'footer.note': 'Δεν επιτρέπεται η αποθήκευση ή/και αναπαραγωγή εικόνας από τις κάμερες του δικτύου μας σε άλλα μέσα χωρίς τη σύμφωνη γνώμη μας.',
      'footer.partner': 'Σε συνεργασία με',
      'ded.eyebrow': 'Αφιέρωση', 'ded.title1': 'Ένα μεγάλο ευχαριστώ', 'ded.title2': 'στο meteolive.gr',
      'ded.text': 'Οι κάμερές μας αποτελούν μέρος του δικτύου meteolive.gr. Χάρη στη στήριξη του Χρήστου Δημητρούλη και της ομάδας του, η ζωντανή εικόνα από τη Βόρεια Ελλάδα φτάνει σε όλους, κάθε μέρα, δωρεάν. Τους αφιερώνουμε αυτή τη σελίδα.',
      'ded.cta': 'Επισκέψου το meteolive.gr',
      'tab.live': 'Ζωντανά', 'tab.timelapse': 'Time-lapse', 'tab.image': 'Εικόνα',
      'v.view': 'Τι βλέπουμε;', 'v.about': 'Επίσης…',
      'v.loading': 'Σύνδεση με την κάμερα…',
      'v.retrying': 'Η σύνδεση αργεί, ξαναδοκιμάζω…',
      'v.fail': 'Η ζωντανή ροή δεν απαντά αυτή τη στιγμή.',
      'v.failHint': 'Δοκίμασε το time-lapse ή άνοιξε την κάμερα στο meteolive.gr.',
      'v.noimg': 'Η εικόνα δεν είναι διαθέσιμη αυτή τη στιγμή.',
      'v.meteo': 'Ζωντανή ροή στο meteolive.gr', 'v.windy': 'Ιστορικό στο Windy', 'v.blog': 'Παλιά σελίδα',
      'v.host': 'Φιλοξενία', 'hc.label': 'Φιλοξενία κάμερας', 'hc.tel': 'Τηλέφωνο', 'hc.dir': 'Οδηγίες', 'hc.site': 'Κράτηση / Site', 'hc.web': 'Site', 'hc.fb': 'Facebook', 'hc.google': 'Google', 'hc.book': 'Κράτηση', 'v.share': 'Ο σύνδεσμος αντιγράφηκε', 'v.retry': 'Ξανά',
      'sun.rise': 'ανατολή', 'sun.set': 'δύση', 'sun.golden': 'golden hour', 'sun.goldenNow': 'golden hour τώρα', 'sun.tomorrow': 'αύριο', 'moon.name': 'φεγγάρι: ανατολή – δύση', 'moon.riseTitle': 'Ώρα και μοίρες (πυξίδα) που ανατέλλει και δύει σήμερα το φεγγάρι', 'f.range': 'εύρος', 'sun.title': 'Golden hour: το ζεστό, χρυσό φως λίγο μετά την ανατολή και λίγο πριν τη δύση', 'regions.link': 'Link',
      'f.dir': 'κατεύθυνση', 'f.alt': 'υψόμετρο', 'f.pop': 'κάτοικοι', 'f.region': 'περιοχή',
      'card.live': 'LIVE', 'card.snap': 'ΕΙΚΟΝΑ', 'st.on': 'ONLINE', 'st.off': 'OFFLINE', 'live.now': 'ΖΩΝΤΑΝΑ',
      'wx.title': 'Καιρός τώρα', 'wx.hum': 'υγρασία', 'wx.wind': 'άνεμος', 'wx.rain': 'βροχή σήμερα', 'wx.feels': 'αίσθηση',
      'wx.station': 'Μετεωρολογικός σταθμός', 'wx.model': 'Open-Meteo · εκτίμηση για την περιοχή', 'wx.at': 'μέτρηση',
      'wx.sun': 'Αίθριος', 'wx.moon': 'Καθαρός ουρανός', 'wx.partly': 'Λίγα σύννεφα', 'wx.cloud': 'Συννεφιά', 'wx.fog': 'Ομίχλη',
      'wx.rainy': 'Βροχή', 'wx.snow': 'Χιόνι', 'wx.storm': 'Καταιγίδα', 'wx.thermo': 'Τώρα', 'map.station': 'Μετ. σταθμός',
      'emy.c2': 'Κίτρινη', 'emy.c3': 'Πορτοκαλί', 'emy.c4': 'Κόκκινη', 'emy.word': 'προειδοποίηση', 'emy.lvl2': 'Κίτρινη προειδοποίηση', 'emy.lvl3': 'Πορτοκαλί προειδοποίηση', 'emy.lvl4': 'Κόκκινη προειδοποίηση',
      'emy.title': 'Προειδοποιήσεις ΕΜΥ', 'emy.more': 'Λεπτομέρειες', 'emy.and': 'και', 'emy.others': 'ακόμα',
      'emy.from': 'Από', 'emy.until': 'έως', 'emy.untilCap': 'Έως', 'emy.area1': 'περιοχή', 'emy.areas': 'περιοχές', 'emy.cams': 'Κάμερες στην περιοχή', 'emy.source': 'Πηγή: ΕΜΥ (emy.gr) μέσω Meteoalarm. Ενημερώνεται κάθε 10 λεπτά.',
      'emy.demo': 'Δείγμα: έτσι θα φαίνεται όταν η ΕΜΥ βγάλει προειδοποίηση.', 'emy.hide': 'Απόκρυψη', 'emy.close': 'Κλείσιμο',
      'emy.t1': 'Ισχυροί άνεμοι', 'emy.t2': 'Χιόνια και παγετός', 'emy.t3': 'Καταιγίδες', 'emy.t4': 'Ομίχλη', 'emy.t5': 'Υψηλές θερμοκρασίες',
      'emy.t6': 'Χαμηλές θερμοκρασίες', 'emy.t7': 'Θαλασσοταραχή', 'emy.t8': 'Κίνδυνος πυρκαγιάς', 'emy.t9': 'Χιονοστιβάδες',
      'emy.t10': 'Έντονες βροχές', 'emy.t12': 'Πλημμύρες', 'emy.t13': 'Βροχές και πλημμύρες',
      'emy.GR004': 'Θράκη', 'emy.GR005': 'Ανατολική Μακεδονία', 'emy.GR006': 'Δυτική Μακεδονία', 'emy.GR007': 'Κεντρική Μακεδονία', 'emy.GR001': 'Θεσσαλία',
      'regionShort.west': 'Δ. Μακεδονία', 'regionShort.central': 'Κ. Μακεδονία', 'regionShort.east': 'Α. Μακ. & Θράκη',
      dirs: ['Β', 'ΒΑ', 'Α', 'ΝΑ', 'Ν', 'ΝΔ', 'Δ', 'ΒΔ']
    },
    en: {
      'nav.cams': 'Cameras', 'nav.regions': 'Regions', 'nav.map': 'Map', 'nav.weather': 'Weather', 'nav.about': 'About', 'nav.contact': 'Contact', 'nav.gallery': 'Gallery', 'nav.news': 'News',
      'news.eyebrow': 'News', 'news.title1': 'What we are', 'news.title2': 'working on', 'news.soon': 'Announcement',
      'news.1': 'Coming soon: an upgrade to our Litochoro camera, with its unique view of the Enipeas gorge and the Olympus ridge!',
      'news.2': 'Our new Litochoro camera is now live! Enjoy the unique view of the Enipeas gorge and the Olympus ridge!',
      'news.4': 'A new camera joins our network: Litochoro Square is now live! Watch the heart of Litochoro, at the foot of Mount Olympus, live.', 'news.4cta': 'See the camera',
      'news.3': 'Our Nestorio camera has been renewed too, with a new live stream!',
      'gal.eyebrow': 'Gallery', 'gal.title1': 'Moments', 'gal.title2': 'from our cameras',
      'gal.text': 'Snow, storms, lightning, rainbows and sunrises caught by the network\'s cameras. Pick a year and tap a photo to see it full screen.',
      'gal.photos': 'photos', 'gal.live': 'Watch this camera live', 'gal.close': 'Close',
      'gal.tag.snow': 'Snow', 'gal.tag.storm': 'Storm', 'gal.tag.sunrise': 'Sunrise', 'gal.tag.rainbow': 'Rainbow', 'gal.tag.lightning': 'Lightning', 'gal.tag.sunset': 'Sunset', 'gal.tag.clouds': 'Clouds', 'gal.tag.shelf': 'Shelf cloud',
      'hero.kicker': 'live cameras · Northern Greece',
      'hero.t1': 'The eyes', 'hero.t2': 'of Northern Greece',
      'hero.lead': 'From Prespes to Evros, from Mount Olympus to Chalkidiki. See the weather exactly as it is right now, free, around the clock.',
      'hero.cta': 'All cameras', 'hero.open': 'Share',
      'qr.site': 'live cameras · Northern Greece', 'qr.scan': 'Scan with your phone camera', 'qr.share': 'Share', 'qr.copy': 'Copy', 'qr.copied': 'Copied',
      'shot.btn': 'Screenshot', 'shot.title': 'Your photo', 'shot.wait': 'Taking the photo…', 'shot.save': 'Save', 'shot.hint': 'Or press and hold the picture to save it.', 'shot.hintIos': 'In the menu that opens, tap “Save Image”.', 'shot.saved': 'Saved to Downloads', 'shot.still': 'From the camera’s latest still image.', 'shot.fail': 'Couldn’t take a photo right now.',
      'stats.cams': 'cameras online', 'stats.regions': 'regions, from Prespes to Evros',
      'stats.olympus': 'metres: Mytikas, which we see every day', 'stats.since': 'the year we started',
      'cams.eyebrow': 'The network', 'cams.title1': 'Our', 'cams.title2': 'cameras', 'cams.search': 'Search a place…',
      'cams.empty': 'No camera matches that name.', 'cams.refresh': 'Images refresh automatically every minute.',
      'cams.updated': 'Last refresh',
      'region.all': 'All', 'region.west': 'Western Macedonia', 'region.central': 'Central Macedonia',
      'region.east': 'E. Macedonia & Thrace', 'region.live': 'Live video', 'region.fav': 'Favorites',
      'fav.add': 'Add to favorites', 'fav.remove': 'Remove from favorites', 'fav.added': 'Added to favorites ★', 'fav.removed': 'Removed from favorites',
      'regions.eyebrow': 'A journey north', 'regions.title1': 'Three regions,', 'regions.title2': 'one sky',
      'regions.cams': 'cameras', 'regions.go': 'See the cameras',
      'rw.text': 'Lakes and mountains: Prespes, Kastoria’s Lake Orestiada, Mount Grammos, snowy Florina and Lake Polyfytos.',
      'rc.text': 'Mount Olympus from four sides, the Thermaic Gulf, Thessaloniki, Lake Kerkini, Kaimaktsalan and the seas of Chalkidiki.',
      're.text': 'Thrace up to the border: Alexandroupoli’s lighthouse and port, Soufli, the town of silk, and Dikaia in Evros.',
      'map.eyebrow': 'Where they are', 'map.title1': 'The camera', 'map.title2': 'map',
      'map.text': 'Every dot is one camera in the network, and its glowing beam shows which way it looks. Tap one to watch it live.',
      'map.load': 'Load map', 'map.records': 'Network highlights',
      'map.loading': 'Loading map…', 'map.hint': 'Tap a dot to open that camera.',
      'map.hintTouch': 'Tap the map to move it, or tap a dot to open that camera.',
      'nav.propose': 'Add a camera', 'pr.title1': 'A camera', 'pr.title2': 'in your place?', 'pr.lead': 'Send us your proposal to install a camera in your area, subject to our evaluation.', 'pr.ad': 'The business or shop that hosts the camera is advertised on our website: with its name and link on the camera page and on the picture.', 'pr.name': 'Full name', 'pr.phone': 'Phone', 'pr.email': 'Email', 'pr.biz': 'Business / shop (if any)', 'pr.place': 'Location (village, town)', 'pr.msg': 'What would the camera see? Tell us a few words', 'pr.send': 'Send proposal', 'pr.sending': 'Sending…', 'pr.ok': 'Thank you! We received your proposal and will get in touch soon.', 'pr.fail': 'Something went wrong. Please try again or email us at', 'pr.need': 'Please fill in name, location and a phone or email.',
      'map.3d': 'Mount Olympus in 3D', 'map.3dSub': 'Fly around the mountain and see the cameras on it', 'map.wx.radar': 'Rain radar', 'map.wx.bolt': 'Lightning', 'map.wx.none': 'Not available now', 'map.wx.live': 'live', 'map.wx.snow': 'Snow', 'map.wx.st': 'Weather stations', 'map.wx.nosnow': 'none', 'map.wx.cm': 'cm', 'map.wx.snowing': 'snowing', 'map.st.more': 'All readings on Weathercloud', 'map.st.own': 'Network station',
      'map.style.sat': 'Satellite', 'map.style.topo': 'Terrain', 'map.style.dark': 'Dark',
      'map.open': 'Open camera', 'map.fail': 'The map didn’t load. Open it on Google Maps',
      'rec.high': 'Highest', 'rec.first': 'First', 'rec.west': 'Westernmost', 'rec.east': 'Easternmost', 'rec.north': 'Northernmost',
      'rec.olympus': 'Mount Olympus', 'rec.city': 'Biggest city',
      'weather.eyebrow': 'Forecast', 'weather.title1': 'Rain, wind', 'weather.title2': 'and temperature',
      'weather.text': 'Windy’s live map with the ECMWF model. Switch layers from the map menu.',
      'weather.load': 'Load weather map',
      'moon.eyebrow': 'The Moon now', 'moon.illum': 'illuminated', 'moon.age': 'age', 'moon.days': 'd',
      'moon.next': 'Next phases · Greece time',
      'moon.0': 'New Moon', 'moon.1': 'Waxing crescent', 'moon.2': 'First quarter', 'moon.3': 'Waxing gibbous',
      'moon.4': 'Full Moon', 'moon.5': 'Waning gibbous', 'moon.6': 'Last quarter', 'moon.7': 'Waning crescent',
      'about.eyebrow': 'Our story', 'about.title1': 'Three friends,', 'about.title2': 'one idea',
      'about.p1': 'In March 2020, three friends from three different walks of life came up with the idea of a Facebook page offering free, live, real-time weather updates for Northern Greece, for farmers, tourists and anyone else who needs them.',
      'about.p2': 'Wanting to support farming in whatever way they could, and to make travel to the region easier, they launched “northellas.eyes” on 15 June 2022: a network of weather cameras, added one by one, that gives a live picture of the weather across Northern Greece.',
      'about.p3': 'The first camera went up on 28 April 2020 in Liti, Thessaloniki, and streamed live on a friend’s website .... Today the network has 30 cameras. They are part of the wider meteolive.gr network run by Christos Dimitroulis.',
      'pillar.1t': 'For farmers', 'pillar.1': 'The weather over your fields before you leave the house.',
      'pillar.2t': 'For travellers', 'pillar.2': 'Snow on the mountain or sun at the beach? Check before you go.',
      'pillar.3t': 'Always free', 'pillar.3': 'No subscriptions and no ads over the picture.',
      'tl.1': 'Cameras installed in Liti and Peristasi.',
      'tl.2': 'Camera installed at the Katerini Nautical Club.',
      'tl.3': 'Dikaia, Evros goes live.',
      'tl.4': 'Cameras installed in Fotina, Pieria and at Lake Kerkini, Serres.',
      'tl.5': 'Camera installed in Derveni, Thessaloniki.',
      'tl.6': 'Camera installed in Soufli, Evros.',
      'tl.7': 'Camera installed at Platamonas Castle.',
      'tl.8': 'Camera installed in Neraida, Kozani.',
      'tl.9': 'Camera installed in Neos Panteleimonas.',
      'tl.10': 'Camera installed in Makrygialos, Pieria.',
      'tl.11': 'Camera installed at the Thessaloniki Nautical Club.',
      'tl.12': 'Camera installed in Xino Nero, Florina.',
      'tl.13': 'Camera installed at Lake Kastoria.',
      'tl.14': 'Cameras installed in Florina (Sakoulevas river) and Nymfaio.',
      'tl.15': 'Camera installed in Psarades, Prespes.',
      'tl.16': 'Cameras installed in Alexandroupoli and Neoi Poroi, Pieria.',
      'tl.17': 'Camera installed in Naousa, Imathia.',
      'tl.18': 'Camera installed in Afytos, Chalkidiki.',
      'tl.19': 'Camera installed in Palaiochori, Chalkidiki.',
      'tl.20': 'Camera installed in Ouranoupoli, Chalkidiki.',
      'tl.21': 'Camera installed in Old Agios Athanasios.',
      'tl.22': 'New location for the camera in Soufli, Evros.',
      'tl.23': 'Camera installed in Nestorio, Kastoria.',
      'tl.24': 'Camera installed in Litochoro (Enipeas Gorge).',
      'tl.25': 'New location for the camera in Florina.',
      'tl.26': 'Camera installed in Kastania, Servia.',
      'tl.27': 'Camera installed in Doltso, Kastoria.',
      'tl.28': 'Camera installed at Eleftherias Square, Litochoro.',
      'tl.nextT': 'To be continued…', 'tl.next': 'The next camera could be at your place.',
      'hosts.eyebrow': 'Thank you', 'hosts.title1': 'Our camera', 'hosts.title2': 'hosts',
      'hosts.text': 'Every camera exists thanks to a person or a business who gave it a spot with a view.',
      'hosts.cta': 'Would you like a camera at your hotel or business?', 'hosts.ctaLink': 'Send us a message',
      'contact.eyebrow': 'Contact', 'contact.title1': 'Stay', 'contact.title2': 'in touch',
      'contact.text': 'Daily snapshots, snowfalls, storms and sunsets from all over Northern Greece. For partnerships, new cameras or anything else, message us on social media.',
      'contact.group': 'Facebook group', 'contact.groupSub': 'Share your photos',
      'xmas.greet': 'Merry Christmas & Happy New Year!', 'xmas.foot': 'Season’s greetings from the Northellas.eyes team! 🎄',
      'footer.tag': 'Free, live weather updates for Northern Greece from our camera network.',
      'footer.note': 'Images from our cameras may not be saved or republished elsewhere without our permission.',
      'footer.partner': 'In partnership with',
      'ded.eyebrow': 'Dedication', 'ded.title1': 'A big thank you', 'ded.title2': 'to meteolive.gr',
      'ded.text': 'Our cameras are part of the meteolive.gr network. Thanks to the support of Christos Dimitroulis and his team, the live view of Northern Greece reaches everyone, every day, for free. We dedicate this site to them.',
      'ded.cta': 'Visit meteolive.gr',
      'tab.live': 'Live', 'tab.timelapse': 'Time-lapse', 'tab.image': 'Image',
      'v.view': 'What we see', 'v.about': 'About the place',
      'v.loading': 'Connecting to the camera…',
      'v.retrying': 'Slow connection, trying again…',
      'v.fail': 'The live stream isn’t responding right now.',
      'v.failHint': 'Try the time-lapse, or open the camera on meteolive.gr.',
      'v.noimg': 'The image isn’t available right now.',
      'v.meteo': 'Live stream on meteolive.gr', 'v.windy': 'History on Windy', 'v.blog': 'Old page',
      'v.host': 'Hosted by', 'hc.label': 'Camera hosted by', 'hc.tel': 'Call', 'hc.dir': 'Directions', 'hc.site': 'Book / Website', 'hc.web': 'Website', 'hc.fb': 'Facebook', 'hc.google': 'Google', 'hc.book': 'Book', 'v.share': 'Link copied', 'v.retry': 'Retry',
      'sun.rise': 'sunrise', 'sun.set': 'sunset', 'sun.golden': 'golden hour', 'sun.goldenNow': 'golden hour now', 'sun.tomorrow': 'tomorrow', 'moon.name': 'moon: rise – set', 'moon.riseTitle': 'Time and compass bearing of today\'s moonrise and moonset', 'f.range': 'view', 'sun.title': 'Golden hour: the warm, golden light just after sunrise and just before sunset', 'regions.link': 'Link',
      'f.dir': 'direction', 'f.alt': 'altitude', 'f.pop': 'residents', 'f.region': 'region',
      'card.live': 'LIVE', 'card.snap': 'IMAGE', 'st.on': 'ONLINE', 'st.off': 'OFFLINE', 'live.now': 'LIVE',
      'wx.title': 'Weather now', 'wx.hum': 'humidity', 'wx.wind': 'wind', 'wx.rain': 'rain today', 'wx.feels': 'feels like',
      'wx.station': 'Weather station', 'wx.model': 'Open-Meteo · estimate for the area', 'wx.at': 'reading',
      'wx.sun': 'Clear', 'wx.moon': 'Clear sky', 'wx.partly': 'Partly cloudy', 'wx.cloud': 'Cloudy', 'wx.fog': 'Fog',
      'wx.rainy': 'Rain', 'wx.snow': 'Snow', 'wx.storm': 'Thunderstorm', 'wx.thermo': 'Now', 'map.station': 'Weather station',
      'emy.c2': 'Yellow', 'emy.c3': 'Orange', 'emy.c4': 'Red', 'emy.word': 'warning', 'emy.lvl2': 'Yellow warning', 'emy.lvl3': 'Orange warning', 'emy.lvl4': 'Red warning',
      'emy.title': 'HNMS weather warnings', 'emy.more': 'Details', 'emy.and': 'and', 'emy.others': 'more',
      'emy.from': 'From', 'emy.until': 'until', 'emy.untilCap': 'Until', 'emy.area1': 'region', 'emy.areas': 'regions', 'emy.cams': 'Cameras in the area', 'emy.source': 'Source: Hellenic National Meteorological Service (emy.gr) via Meteoalarm. Updated every 10 minutes.',
      'emy.demo': 'Sample: this is how it will look when HNMS issues a warning.', 'emy.hide': 'Hide', 'emy.close': 'Close',
      'emy.t1': 'Strong winds', 'emy.t2': 'Snow and ice', 'emy.t3': 'Thunderstorms', 'emy.t4': 'Fog', 'emy.t5': 'High temperatures',
      'emy.t6': 'Low temperatures', 'emy.t7': 'Coastal event', 'emy.t8': 'Forest fire risk', 'emy.t9': 'Avalanches',
      'emy.t10': 'Heavy rain', 'emy.t12': 'Flooding', 'emy.t13': 'Rain and flooding',
      'emy.GR004': 'Thrace', 'emy.GR005': 'East Macedonia', 'emy.GR006': 'West Macedonia', 'emy.GR007': 'Central Macedonia', 'emy.GR001': 'Thessaly',
      'regionShort.west': 'W. Macedonia', 'regionShort.central': 'C. Macedonia', 'regionShort.east': 'E. Mac. & Thrace',
      dirs: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    }
  };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };
  const params = new URLSearchParams(location.search);
  // The language comes from the address: /en/ is the English site (its own pages for Google), / the Greek one.
  const EN_SITE = /^\/en(\/|$)/.test(location.pathname);
  let lang = EN_SITE ? 'en' : 'el';
  const t = (k) => T[lang][k] ?? T.el[k] ?? k;
  const L = (o) => (o ? o[lang] || o.el : '');
  const locale = () => (lang === 'el' ? 'el-GR' : 'en-GB');
  const numFmt = {};
  const num = (n) => (numFmt[lang] ||= new Intl.NumberFormat(locale())).format(Number(n));
  const m = () => (lang === 'el' ? 'μ' : 'm');
  const dirName = (deg) => t('dirs')[Math.round(((deg % 360) + 360) % 360 / 45) % 8];

  // ── Sources ─────────────────────────────────────────────
  const windyImg = (id) => `https://images-webcams.windy.com/${String(id).slice(-2)}/${id}/current/full/${id}.jpg`;
  const windyPlayer = (id) => `https://webcams.windy.com/webcams/public/embed/player/${id}/day`;
  const bucket = () => Math.floor(Date.now() / REFRESH_MS);
  const bust = (url) => url + (url.includes('?') ? '&' : '?') + 't=' + bucket();
  const snapOf = (cam) => (cam.snap ? cam.snap : cam.windy ? windyImg(cam.windy) : '');
  const altSnapOf = (cam) => (cam.snap && cam.windy ? windyImg(cam.windy) : '');
  const meteoUrl = (cam) => `https://www.meteolive.gr/p/${cam.meteo}.html`;
  const camById = (id) => CAMS.find((c) => c.id === id);
  // Host button: their own site when we know it, otherwise a Google Maps search for the place (phone, site, directions).
  const hostUrl = (cam) => {
    const h = cam.host;
    if (!h || !h.name || h.person) return h && h.url || '';
    return h.url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name} ${cam.name.el.split(' – ')[0]}`.trim())}`;
  };

  function loadImg(img, cam) {
    const primary = snapOf(cam);
    const alt = altSnapOf(cam);
    if (!primary) return;
    img.onerror = () => {
      if (alt && !img.dataset.alt) { img.dataset.alt = '1'; img.src = bust(alt); return; }
      img.classList.remove('is-loaded');
      img.removeAttribute('src');
    };
    img.onload = () => img.classList.add('is-loaded');
    img.src = bust(img.dataset.alt && alt ? alt : primary);
  }

  // Fetch a fresh still in the background and swap it in. Always tries the
  // camera's own image first, so a one-off failure doesn't leave it on the
  // slower Windy fallback for good.
  function refreshImg(img, cam, onSwap) {
    const primary = snapOf(cam);
    const alt = altSnapOf(cam);
    if (!primary) return;
    const tryLoad = (url, next) => {
      const pre = new Image();
      pre.onload = () => {
        img.dataset.alt = url === primary ? '' : '1';
        img.src = pre.src;
        if (onSwap) onSwap();
      };
      if (next) pre.onerror = next;
      pre.src = bust(url);
    };
    tryLoad(primary, alt ? () => tryLoad(alt) : null);
  }

  // ── HLS ─────────────────────────────────────────────────
  // hls.js is only fetched when a stream needs it (computers without native
  // HLS); phones play streams natively and never download it.
  const HLSJS = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js';
  let hlsJsLoad = null;
  function loadHlsJs() {
    if (window.Hls) return Promise.resolve();
    hlsJsLoad = hlsJsLoad || new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = HLSJS;
      s.onload = () => (window.Hls ? ok() : fail());
      s.onerror = () => { hlsJsLoad = null; fail(); };
      document.head.appendChild(s);
    });
    return hlsJsLoad;
  }

  // Plays a live stream and keeps it alive: network and decode errors are
  // recovered in place, stalls jump back to the live edge, and a stream that
  // dies is reloaded a few times before we give up and show the fallback.
  function playHls(video, url, { onPlay, onFail, onRetry, timeout = 15000, giveUpAfter = 45000 } = {}) {
    let done = false;      // gave up or destroyed
    let started = false;   // first frame shown
    let hls = null;
    let attempt = 0;
    let since = Date.now(); // last time the stream was playing (or when we started)
    let startTimer = null;
    let stallTimer = null;
    const nativeHls = !!video.canPlayType('application/vnd.apple.mpegurl');
    const hlsJsOk = !!(window.MediaSource || window.ManagedMediaSource);
    // Prefer the browser's own HLS player (iPhone, Safari, Android): it needs
    // no CORS headers from the stream server. When both engines exist, each
    // reload switches to the other one, so a stream one engine can't play
    // still gets a chance on the other.
    let useHlsJs = hlsJsOk && !nativeHls;

    const clearTimers = () => { clearTimeout(startTimer); clearTimeout(stallTimer); };
    function teardown() {
      clearTimers();
      if (hls) { hls.destroy(); hls = null; }
      video.removeAttribute('src');
      try { video.load(); } catch { /* noop */ }
    }
    function giveUp() {
      if (done) return;
      done = true;
      teardown();
      onFail && onFail();
    }
    // Reload the whole stream with growing pauses; give up only after
    // `giveUpAfter` ms of trying without a picture.
    function restart() {
      if (done) return;
      if (Date.now() - since > giveUpAfter) { giveUp(); return; }
      attempt += 1;
      teardown();
      if (nativeHls && hlsJsOk) useHlsJs = !useHlsJs;
      if (!started && onRetry) onRetry(attempt);
      setTimeout(() => { if (!done) start(); }, Math.min(1000 * attempt, 3000));
    }
    const toLiveEdge = () => {
      if (hls && hls.liveSyncPosition) video.currentTime = hls.liveSyncPosition;
      else if (video.seekable.length) video.currentTime = Math.max(0, video.seekable.end(video.seekable.length - 1) - 2);
    };

    function start() {
      clearTimers();
      startTimer = setTimeout(restart, timeout);
      if (useHlsJs && !window.Hls) {
        loadHlsJs().then(() => { if (!done) start(); }, () => {
          useHlsJs = false;
          if (done) return;
          if (nativeHls) start(); else giveUp();
        });
        return;
      }
      if (useHlsJs) {
        let mediaRecoveries = 0;
        hls = new window.Hls({
          lowLatencyMode: false,
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 8,
          maxBufferLength: 30,
          backBufferLength: 30,
          startFragPrefetch: true,
          capLevelToPlayerSize: true,
          manifestLoadingMaxRetry: 6,
          manifestLoadingRetryDelay: 1000,
          levelLoadingMaxRetry: 6,
          fragLoadingMaxRetry: 8,
          fragLoadingRetryDelay: 1000
        });
        hls.on(window.Hls.Events.ERROR, (_, data) => {
          if (!data.fatal) return;
          if (data.type === window.Hls.ErrorTypes.MEDIA_ERROR && mediaRecoveries < 2) {
            mediaRecoveries += 1;
            hls.recoverMediaError();
          } else if (data.type === window.Hls.ErrorTypes.NETWORK_ERROR && started) {
            hls.startLoad();
          } else {
            restart();
          }
        });
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => { video.play().catch(() => {}); });
        hls.loadSource(url);
        hls.attachMedia(video);
      } else if (nativeHls) {
        video.src = url;
        video.play().catch(() => {});
      } else {
        setTimeout(giveUp, 0);
      }
    }

    video.addEventListener('playing', () => {
      clearTimers();
      attempt = 0;
      since = Date.now();
      if (!started) { started = true; onPlay && onPlay(); }
    });
    // Buffering for a while: jump to the live edge, then reload if still stuck.
    video.addEventListener('waiting', () => {
      if (!started || done) return;
      clearTimeout(stallTimer);
      stallTimer = setTimeout(() => {
        toLiveEdge();
        video.play().catch(() => {});
        stallTimer = setTimeout(restart, 10000);
      }, 6000);
    });
    video.addEventListener('error', () => { if (!useHlsJs && video.getAttribute('src')) restart(); });
    // Coming back to the tab: catch up to live instead of playing old video.
    const onVisible = () => { if (document.visibilityState === 'visible' && started && !done && !video.paused) { toLiveEdge(); video.play().catch(() => {}); } };
    document.addEventListener('visibilitychange', onVisible);

    start();
    return { destroy() { done = true; teardown(); document.removeEventListener('visibilitychange', onVisible); } };
  }

    const playSvg = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const arrowSvg = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  // ── Grid ────────────────────────────────────────────────
  let filter = 'all';
  let query = '';

  // ── Favorites (kept on this device) ─────────────────────
  const favs = new Set((() => { try { return JSON.parse(store.get('nhe-favs') || '[]'); } catch { return []; } })());
  const isFav = (cam) => favs.has(cam.id);
  const starSvg = '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';

  function paintFavButton(el, cam) {
    const on = isFav(cam);
    el.classList.toggle('is-on', on);
    el.setAttribute('aria-pressed', on);
    el.setAttribute('aria-label', t(on ? 'fav.remove' : 'fav.add'));
    el.title = t(on ? 'fav.remove' : 'fav.add');
  }

  function toggleFav(cam) {
    if (isFav(cam)) favs.delete(cam.id); else favs.add(cam.id);
    store.set('nhe-favs', JSON.stringify([...favs]));
    toast(t(isFav(cam) ? 'fav.added' : 'fav.removed'));
    if (filter === 'fav' && !favs.size) { setFilter('all'); } else { renderGrid(); }
    updateChips();
    if (current) paintFavButton($('#vFav'), current);
  }
  const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ');

  function visibleCams() {
    const q = norm(query);
    const list = CAMS.filter((c) => {
      if (filter === 'live' && !c.hls) return false;
      if (filter === 'fav' && !isFav(c)) return false;
      if (!['all', 'live', 'fav'].includes(filter) && c.region !== filter) return false;
      if (!q) return true;
      return norm([c.name.el, c.name.en, c.area.el, c.area.en, c.id].join(' ')).includes(q);
    });
    // Starred cameras come first, otherwise the catalogue order stays.
    return list.sort((a, b) => isFav(b) - isFav(a));
  }

  // ── Online / offline status ─────────────────────────────
  // Each camera is probed every couple of minutes: its live playlist when it
  // has one, otherwise its latest still. The viewer's player also reports in.
  const STATUS_MS = 2 * 60 * 1000;
  const camStatus = {};
  const misses = {};
  let lastCheck = 0;

  function statusBadge(cam) {
    return cam.hls
      ? `<span class="badge badge--live"><i></i> ${t('card.live')}</span>`
      : `<span class="badge">${t('card.snap')}</span>`;
  }

  // The camera view shows whether the open camera is online right now.
  function paintViewerStatus() {
    const el = $('#vStatus');
    const st = current && camStatus[current.id];
    el.hidden = !st;
    if (!st) return;
    el.className = `badge v-status badge--${st}`;
    el.innerHTML = `<i></i> ${t(st === 'on' ? 'st.on' : 'st.off')}`;
  }

  function paintStatus(cam) {
    if (current === cam) paintViewerStatus();
    const pin = mapPins.find((p) => p.cam === cam);
    const el = pin && pin.mk.getElement();
    if (el) el.classList.toggle('pin--off', camStatus[cam.id] === 'off');
  }

  function setStatus(cam, st) {
    if (camStatus[cam.id] === st) return;
    camStatus[cam.id] = st;
    paintStatus(cam);
  }

  async function probeStream(url) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(url, { cache: 'no-store', signal: ctl.signal });
      if (!r.ok) return 'off';
      return /#EXT(INF|-X-STREAM-INF)/.test(await r.text()) ? 'on' : 'off';
    } catch (e) {
      if (ctl.signal.aborted) return 'off';
      // Hosts without CORS: all we can learn is whether the server answers.
      try { await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctl.signal }); return 'on'; } catch { return 'off'; }
    } finally {
      clearTimeout(timer);
    }
  }

  function probeImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      const timer = setTimeout(() => { img.src = ''; resolve('off'); }, 15000);
      img.onload = () => { clearTimeout(timer); resolve('on'); };
      img.onerror = () => { clearTimeout(timer); resolve('off'); };
      img.src = bust(url);
    });
  }

  function checkStatus() {
    if (document.visibilityState === 'hidden') return;
    lastCheck = Date.now();
    CAMS.forEach(checkOne);
  }

  async function checkOne(cam) {
    let st = 'off';
    if (cam.hls) st = await probeStream(cam.hls);
    else if (snapOf(cam)) st = await probeImage(snapOf(cam));
    // A camera that was online needs two misses in a row before it shows offline.
    if (st === 'off' && camStatus[cam.id] === 'on' && !misses[cam.id]) { misses[cam.id] = 1; return; }
    misses[cam.id] = 0;
    setStatus(cam, st);
  }

  // ── Live weather ────────────────────────────────────────
  // Every camera gets current conditions for its spot; the three cameras that sit
  // next to one of the network's own weather stations show that station's reading.
  const STATIONS = window.NHE_STATIONS || [];
  const WX_URL = '/weather';
  const WX_MS = 10 * 60 * 1000;
  const wx = {};
  const stWx = {};
  let lastWx = 0;
  const wxPaths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    moon: '<path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1z"/>',
    partly: '<path d="M8.5 2.5v1.6M3.4 4.9l1.1 1.1M1.8 10h1.6M13.6 4.9l-1.1 1.1"/><path d="M5.2 13.1a3.9 3.9 0 0 1 6.9-4.9"/><path d="M9 20.5h8.5a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-9.8 1.1A3.1 3.1 0 0 0 9 20.5z"/>',
    cloud: '<path d="M7 19h10.5a4.2 4.2 0 0 0 .5-8.4 6.2 6.2 0 0 0-11.8 1.5A3.5 3.5 0 0 0 7 19z"/>',
    fog: '<path d="M7 13h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 13z"/><path d="M4 17h16M7 20.5h10"/>',
    rainy: '<path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 15z"/><path d="M8.5 18l-1 3M12.5 18l-1 3M16.5 18l-1 3"/>',
    snow: '<path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 15z"/><path d="M8 18.5h.01M12 18.5h.01M16 18.5h.01M10 21h.01M14 21h.01"/>',
    storm: '<path d="M7 15h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.4A3.3 3.3 0 0 0 7 15z"/><path d="M12.8 15.5 10.6 19h3l-2.2 3.5"/>',
    thermo: '<path d="M10 14.3V5a2 2 0 1 1 4 0v9.3a4 4 0 1 1-4 0z"/><path d="M12 11v5"/>'
  };
  const wxKind = (c, day) => (c == null ? 'thermo'
    : c === 0 ? (day === 0 ? 'moon' : 'sun')
      : c <= 2 ? 'partly'
        : c === 3 ? 'cloud'
          : c <= 48 ? 'fog'
            : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow'
              : c >= 95 ? 'storm' : 'rainy');
  const wxIcon = (kind) => `<svg class="wxi wxi--${kind}" viewBox="0 0 24 24" aria-hidden="true">${wxPaths[kind]}</svg>`;
  const deg = (v, digits = 0) => `${Number(v).toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits })}°`;
  const stationOf = (cam) => STATIONS.find((s) => s.code === cam.station);
  // A station that has not reported for three hours is treated as down.
  const freshStation = (code) => {
    const s = code && stWx[code];
    return s && typeof s.temp === 'number' && Date.now() / 1000 - s.at < 3 * 3600 ? s : null;
  };

  function wxOf(cam) {
    const base = wx[cam.id];
    const s = freshStation(cam.station);
    if (s) return { ...(base || {}), ...s, feels: null, kind: wxKind(base && base.code, base && base.day), station: stationOf(cam) };
    return base ? { ...base, kind: wxKind(base.code, base.day) } : null;
  }

  function paintCardWx(card, cam) {
    const el = $('.card__wx', card);
    const w = wxOf(cam);
    el.hidden = !w;
    if (w) {
      el.innerHTML = `${wxIcon(w.kind)}${deg(w.temp)}`;
      el.title = t('wx.' + w.kind);
    }
  }

  // Weather sits in the facts row of the open camera, as one more box (like altitude or residents).
  function paintViewerWx() {
    const box = $('#vFacts .fact--wx');
    const w = current && wxOf(current);
    if (!box) return;
    box.hidden = !w;
    const facts = box.parentNode;
    facts.classList.toggle('facts--4', [...facts.children].filter((c) => !c.hidden).length === 4);
    if (!w) return;
    const wind = `${w.wind} km/h${w.wind && w.wdir != null ? ` ${dirName(w.wdir)}` : ''}`;
    box.title = w.station ? `${t('wx.station')} · ${L(w.station.name)}` : t('wx.model');
    box.innerHTML = `${wxIcon(w.kind)}<b>${deg(w.temp, w.station ? 1 : 0)}</b><span>${t('wx.' + w.kind)} · ${wind}</span>`;
  }

  // One box for the Sun (sunrise–sunset, golden hour, compass degrees) and one for the Moon
  // (moonrise / moonset time and degrees), both computed locally by sun.js / moon.js.
  function paintViewerSun() {
    const box = $('#vSun');
    const SUN = window.NHE_SUN;
    const MOON = window.NHE_MOON;
    const cam = current;
    if (!box) return;
    if (!SUN || !cam || !cam.ll) { box.hidden = true; return; }
    const now = new Date();
    const hm = new Intl.DateTimeFormat(locale(), { timeZone: 'Europe/Athens', hour: '2-digit', minute: '2-digit', hour12: false });
    const f = (d) => (d ? hm.format(d) : '–');
    const s = SUN.sunDay(cam.ll[0], cam.ll[1], now);
    // the golden hour that is on now or comes next (tomorrow morning after the evening one)
    let g = [s.morning, s.evening].find((r) => r && r[1] > now);
    let tomorrow = false;
    if (!g) { const n = SUN.sunDay(cam.ll[0], cam.ll[1], new Date(now.getTime() + 864e5)); g = n.morning; tomorrow = true; }
    const sunIcon = '<svg class="sunrow__i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="15" r="4.5"/><path d="M12 5v2.5M5.2 8.6l1.8 1.8M18.8 8.6 17 10.4M2.5 19.5h19M3 15h2M19 15h2"/></svg>';
    const moonIcon = '<svg class="sunrow__i sunrow__i--moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4a7.5 7.5 0 1 0 6 11.6A8 8 0 0 1 14.5 4z"/></svg>';
    const deg = (a) => (a != null ? `${Math.round(a)}°` : '–');
    let html = `<div class="sunrow__c sunrow__c--sun${s.golden ? ' is-now' : ''}" title="${t('sun.title')}">${sunIcon}`
      + `<b>${f(s.sunrise)}–${f(s.sunset)}</b>`
      + `<small class="sunrow__deg">${t('sun.rise')} ${deg(s.riseAz)} · ${t('sun.set')} ${deg(s.setAz)}</small>`
      + `<em class="sunrow__gold">${s.golden ? t('sun.goldenNow') : t('sun.golden') + (tomorrow ? ` (${t('sun.tomorrow')})` : '')} <i>${g ? `${f(g[0])}–${f(g[1])}` : '–'}</i></em></div>`;
    if (MOON && MOON.moonDay) {
      // local (Athens) midnight of today
      const off = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Athens' })) - new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const day0 = new Date(Math.floor((now.getTime() + off) / 864e5) * 864e5 - off);
      const m = MOON.moonDay(cam.ll[0], cam.ll[1], day0);
      html += `<div class="sunrow__c" title="${t('moon.riseTitle')}">${moonIcon}`
        + `<b>↑${f(m.rise && m.rise.date)} ↓${f(m.set && m.set.date)}</b>`
        + `<small class="sunrow__deg">${t('sun.rise')} ${deg(m.rise && m.rise.az)} · ${t('sun.set')} ${deg(m.set && m.set.az)}</small></div>`;
    }
    box.innerHTML = html;
    box.hidden = false;
  }

  function paintWeather() {
    $$('#grid .card').forEach((card) => { const cam = camById(card.dataset.id); if (cam) paintCardWx(card, cam); });
    if (current) paintViewerWx();
    if (mapWxRepaint) mapWxRepaint();
  }

  async function getJson(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }

  function loadWeather() {
    if (document.visibilityState === 'hidden') return;
    lastWx = Date.now();
    const placed = CAMS.filter((c) => c.ll);
    const ll = placed.map((c) => c.ll.map((n) => n.toFixed(3)).join(',')).join('|');
    getJson(`${WX_URL}?ll=${encodeURIComponent(ll)}`).then((d) => {
      (d.ll || []).forEach((w, i) => { if (placed[i] && w && typeof w.temp === 'number') wx[placed[i].id] = w; });
      paintWeather();
    }).catch(() => {});
    const codes = STATIONS.map((s) => s.code).join(',');
    if (codes) {
      getJson(`${WX_URL}?st=${codes}`).then((d) => { Object.assign(stWx, d.st || {}); paintWeather(); }).catch(() => {});
    }
  }

  function renderGrid() {
    const grid = $('#grid');
    const list = visibleCams();
    $('#empty').hidden = list.length > 0;
    grid.innerHTML = '';
    const frag = document.createDocumentFragment();
    list.forEach((cam, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'card';
      b.dataset.id = cam.id;
      b.style.setProperty('--i', i);
      b.innerHTML = `
        <div class="card__img">
          <div class="card__ph"><img src="/img/logo-128.webp" width="64" height="64" alt=""></div>
          <img alt="" loading="lazy" decoding="async">
          ${statusBadge(cam)}
          <span class="card__fav" role="button" tabindex="0">${starSvg}</span>
          <span class="card__region">${t('regionShort.' + cam.region)}</span>
          <span class="card__play">${playSvg}</span>
          ${cam.dir != null ? `<span class="card__dir" title="${dirName(cam.dir)}"><i style="--dir:${cam.dir}deg"></i></span>` : ''}
        </div>
        <div class="card__body"><h3></h3><div class="card__meta"><span></span>${cam.alt ? `<span>${num(cam.alt)} ${m()}</span>` : ''}</div><span class="card__side"><span class="card__wx" hidden></span>${cardMoon()}</span></div>`;
      $('h3', b).textContent = L(cam.name);
      $('.card__meta span', b).textContent = L(cam.area);
      $('.card__img > img', b).alt = L(cam.name);
      loadImg($('.card__img > img', b), cam);
      paintCardWx(b, cam);
      const star = $('.card__fav', b);
      paintFavButton(star, cam);
      star.addEventListener('click', (e) => { e.stopPropagation(); toggleFav(cam); });
      star.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggleFav(cam); }
      });
      b.addEventListener('click', () => openViewer(cam.id));
      if (finePointer && !reduced) addTilt(b);
      frag.appendChild(b);
    });
    grid.appendChild(frag);
  }

  function addTilt(card) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', `${(x - .5) * 10}deg`);
      card.style.setProperty('--rx', `${(.5 - y) * 8}deg`);
      card.style.setProperty('--gx', `${x * 100}%`);
      card.style.setProperty('--gy', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }

  function updateChips() {
    const counts = {
      cAll: CAMS.length,
      cWest: CAMS.filter((c) => c.region === 'west').length,
      cCentral: CAMS.filter((c) => c.region === 'central').length,
      cEast: CAMS.filter((c) => c.region === 'east').length,
      cLive: CAMS.filter((c) => c.hls).length,
      cFav: favs.size
    };
    $('#chipFav').hidden = !favs.size;
    Object.entries(counts).forEach(([id, n]) => { $('#' + id).textContent = n; });
    requestAnimationFrame(movePill); // measure after the page has laid out once, not in the middle of rendering
  }
  function movePill() {
    const on = $('#chips .chip.is-on');
    const pill = $('#chipPill');
    if (!on) return;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  function setFilter(region) {
    filter = region;
    $$('#chips .chip').forEach((c) => c.classList.toggle('is-on', c.dataset.region === region));
    movePill();
    const on = $('#chips .chip.is-on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
    renderGrid();
  }

  function refreshImages() {
    $$('#grid .card').forEach((card) => {
      const cam = camById(card.dataset.id);
      const img = $('.card__img > img', card);
      const r = card.getBoundingClientRect();
      if (cam && r.bottom > -200 && r.top < innerHeight + 200) {
        refreshImg(img, cam, () => img.classList.add('is-loaded'));
      }
    });
    stampRefresh(new Date());
  }

  let lastRefresh = new Date();
  function stampRefresh(now) {
    if (now) lastRefresh = now;
    const time = lastRefresh.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Athens' });
    $('#lastRefresh').textContent = `· ${t('cams.updated')} ${time}`;
  }

  // ── Regions ─────────────────────────────────────────────
  const regionArt = {
    west: '<svg viewBox="0 0 400 200" preserveAspectRatio="none"><path d="M0 120 L60 70 L110 100 L170 40 L230 95 L290 60 L350 105 L400 80 V200 H0Z" fill="#1a2747" opacity=".8"/><path d="M0 150 C80 140 140 160 200 150 S320 135 400 150 V200 H0Z" fill="#3c5a8a" opacity=".55"/><path d="M0 170 C100 160 180 178 260 168 S360 160 400 170 V200 H0Z" fill="#101a33"/></svg>',
    central: '<svg viewBox="0 0 400 200" preserveAspectRatio="none"><path d="M0 130 L80 100 L150 60 L185 25 L205 45 L230 15 L260 50 L320 90 L400 110 V200 H0Z" fill="#1d2a4f"/><path d="M185 25 L205 45 L230 15 L245 32 L228 40 L205 58 L192 42Z" fill="#e8eeff" opacity=".7"/><path d="M0 165 C90 155 170 172 250 160 S350 150 400 160 V200 H0Z" fill="#0f1a35"/></svg>',
    east: '<svg viewBox="0 0 400 200" preserveAspectRatio="none"><path d="M0 140 L70 120 L130 135 L200 110 L270 128 L340 105 L400 120 V200 H0Z" fill="#17325a" opacity=".85"/><rect x="300" y="78" width="10" height="46" fill="#e8eeff" opacity=".85"/><path d="M296 78 L314 78 L305 66Z" fill="#ffb24a"/><path d="M0 160 C100 152 200 170 300 158 S380 152 400 158 V200 H0Z" fill="#0f1f3d"/></svg>'
  };
  // Each region has its own page (built by scripts/build-seo.mjs); keep these slugs stable, links get shared.
  const REGION_SLUG = { west: 'dytiki-makedonia', central: 'kentriki-makedonia', east: 'anatoliki-makedonia-thraki' };
  const REGION_SLUG_EN = { west: 'western-macedonia', central: 'central-macedonia', east: 'eastern-macedonia-thrace' };
  function renderRegions() {
    const box = $('#regionCards');
    // The cards are already in the HTML (scripts/build-seo.mjs writes them), so they show before this script runs:
    // just wire them up. They are only drawn here when missing.
    const prebuilt = $$('.region', box);
    if (prebuilt.length === 3 && !renderRegions.done) {
      renderRegions.done = true;
      prebuilt.forEach((b) => wireRegion(b, b.dataset.region));
      observeReveals();
      return;
    }
    renderRegions.done = true;
    box.innerHTML = '';
    const keys = { west: 'rw', central: 'rc', east: 're' };
    ['west', 'central', 'east'].forEach((r, i) => {
      const cams = CAMS.filter((c) => c.region === r);
      const b = document.createElement('div');
      b.setAttribute('role', 'button');
      b.tabIndex = 0;
      b.className = `region region--${r} reveal`;
      b.style.setProperty('--d', `${i * .12}s`);
      b.innerHTML = `<div class="region__art">${regionArt[r]}</div>
        <div class="region__num">${cams.length}<small>${t('regions.cams')}</small></div>
        <h3></h3><p></p><ul></ul>
        <span class="region__go">${t('regions.go')} ${arrowSvg}</span>
        <a class="region__link" href="${lang === 'en' ? `/en/regions/${REGION_SLUG_EN[r]}/` : `/kameres/${REGION_SLUG[r]}/`}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L11.6 6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6"/></svg>${t('regions.link')}</a>`;
      $('h3', b).textContent = t('region.' + r);
      $('p', b).textContent = t(keys[r] + '.text');
      const ul = $('ul', b);
      const shorts = cams.map((c) => L(c.name).split(' – ')[0]);
      cams.forEach((c, j) => {
        const li = document.createElement('li');
        li.textContent = shorts.indexOf(shorts[j]) !== shorts.lastIndexOf(shorts[j]) ? L(c.name).split(' – ')[1] : shorts[j];
        ul.appendChild(li);
      });
      wireRegion(b, r);
      box.appendChild(b);
    });
    observeReveals();
  }
  function wireRegion(b, r) {
    const go = () => {
      setFilter(r);
      $('#cams').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    };
    b.addEventListener('click', (e) => { if (!e.target.closest('.region__link')) go(); });
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); go(); } });
  }

  function renderRecords() {
    const recs = [
      ['rec.high', 'agiosathanasios', `${num(1200)} ${m()}`],
      ['rec.olympus', 'litochoro', `${num(2918)} ${m()}`],
      ['rec.first', 'liti', '2020'],
      ['rec.city', 'noth', num(802573), { el: 'Θεσσαλονίκη – Καλαμαριά', en: 'Thessaloniki – Kalamaria' }],
      ['rec.west', 'psarades', '21°E'],
      ['rec.east', 'soufli', '26°E'],
      ['rec.north', 'dikaia', '41.7°N']
    ];
    const ul = $('#dirList');
    ul.innerHTML = '';
    recs.forEach(([k, id, val, label]) => {
      const cam = camById(id);
      if (!cam) return;
      const li = document.createElement('li');
      li.innerHTML = `<button type="button"><span class="mini-compass"><i style="--dir:${cam.dir ?? 0}deg"></i></span><span><small></small><span class="n"></span></span><b></b></button>`;
      $('small', li).textContent = t(k);
      $('.n', li).textContent = L(label || cam.name);
      $('b', li).textContent = val;
      $('button', li).addEventListener('click', () => openViewer(id));
      ul.appendChild(li);
    });
  }

  function renderMarquees() {
    const names = CAMS.map((c) => L(c.name).split(' – ')[0]);
    const strip = $('#stripTrack');
    strip.innerHTML = '';
    [...names, ...names].forEach((n) => { const s = document.createElement('span'); s.textContent = n; strip.appendChild(s); });
    const half = Math.ceil(PARTNERS.length / 2);
    [['#partnersA', PARTNERS.slice(0, half)], ['#partnersB', PARTNERS.slice(half)]].forEach(([sel, list]) => {
      const row = $(sel);
      row.innerHTML = '';
      [...list, ...list, ...list, ...list].forEach((n) => { const s = document.createElement('span'); s.textContent = n; row.appendChild(s); });
    });
  }

  // Camera the hero's "watch live" button opens.

  // ── Viewer ──────────────────────────────────────────────
  const viewer = $('#viewer');
  let current = null;
  let tab = null;
  let player = null;
  let viewerTimer = null;
  let pushedEntry = false; // whether opening the viewer added a history entry

  function tabsFor(cam) {
    const tabs = [];
    if (cam.hls) tabs.push('live');
    if (cam.windy && !cam.stillOnly) tabs.push('timelapse');
    if (snapOf(cam)) tabs.push('image');
    return tabs;
  }

  function fillViewerText(cam) {
    paintFavButton($('#vFav'), cam);
    paintViewerStatus();
    paintViewerWx();
    paintViewerEmy();
    $('#vName').textContent = L(cam.name);
    $('#vArea').textContent = `${L(cam.area)} · ${t('region.' + cam.region)}`;
    const view = $('#vView');
    const about = $('#vAbout');
    view.textContent = L(cam.view);
    about.textContent = L(cam.about);
    [view, about].forEach((el, i) => { el.classList.remove('reveal-text'); void el.offsetWidth; el.style.animationDelay = `${.1 + i * .1}s`; el.classList.add('reveal-text'); });

    const facts = $('#vFacts');
    facts.innerHTML = '';
    const fact = (html, cls = '') => { const d = document.createElement('div'); d.className = 'fact ' + cls; d.innerHTML = html; facts.appendChild(d); };
    if (cam.dir != null) {
      // each camera sees about 100°: its bearing ±50°
      const r0 = (cam.dir + 310) % 360, r1 = (cam.dir + 50) % 360;
      fact(`<div class="dial" style="--dir:${cam.dir}deg"><i class="needle"></i></div><b>${dirName(cam.dir)} · ${cam.dir}°</b><span>${t('f.dir')}</span><small class="fact__sub">${t('f.range')} ${r0}°–${r1}°</small>`, 'fact--compass');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const n = $('.needle', facts);
        if (n) n.style.transform = `rotate(${cam.dir}deg)`;
      }));
    }
    if (cam.alt) fact(`<b>${num(cam.alt)} ${m()}</b><span>${t('f.alt')}</span>`);
    if (cam.pop) fact(`<b>${num(cam.pop[0])}</b><span>${t('f.pop')}${typeof cam.pop[1] === 'number' ? ` (${cam.pop[1]})` : ''}</span>`);
    if (facts.children.length < (cam.ll ? 2 : 3)) fact(`<b>${t('regionShort.' + cam.region)}</b><span>${t('f.region')}</span>`);
    const wxBox = document.createElement('div');
    wxBox.className = 'fact fact--wx';
    wxBox.hidden = true;
    facts.insertBefore(wxBox, facts.children[cam.dir != null ? 1 : 0] || null);
    paintViewerWx();
    facts.hidden = !facts.children.length;
    paintViewerSun();

    const meta = $('#vMeta');
    meta.innerHTML = '';
    const add = (text, href, cls) => {
      const el = document.createElement(href ? 'a' : 'span');
      el.textContent = text;
      if (href) { el.href = href; el.target = '_blank'; el.rel = 'noopener'; }
      if (cls) el.className = cls;
      meta.appendChild(el);
    };
    if (cam.meteo) add(t('v.meteo') + ' ↗', meteoUrl(cam), cam.hls ? '' : 'primary');
    paintHostCard(cam);
    if (cam.host && cam.host.name && !cam.host.card) {
      const url = hostUrl(cam);
      add(`${t('v.host')}: ${cam.host.name}${url ? ' ↗' : ''}`, url, url ? 'host' : 'host host--text');
    }
    if (cam.windy) add(t('v.windy') + ' ↗', `https://windy.com/webcams/${cam.windy}`);
    if (cam.blog) add(t('v.blog') + ' ↗', cam.blog);

    // each camera has its own Flag Counter (cam.fc); the image hit is what counts the visit
    const flag = $('#vFlag');
    flag.hidden = !cam.fc;
    flag.innerHTML = cam.fc ? `<a href="https://s01.flagcounter.com/more/${cam.fc}" target="_blank" rel="noopener"><img src="https://s01.flagcounter.com/count2/${cam.fc}/bg_111D3A/txt_F2F5FB/border_111D3A/columns_4/maxflags_12/viewers_0/labels_1/pageviews_1/flags_0/percent_0/" alt="Flag Counter"></a>` : '';

    const tabs = $('#vTabs');
    tabs.innerHTML = '';
    tabsFor(cam).forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = t('tab.' + k);
      b.dataset.tab = k;
      b.className = k === tab ? 'is-on' : '';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => showTab(k));
      tabs.appendChild(b);
    });
  }

  // Host card under the picture: logo, one line, Phone / Directions / Site (only for hosts with host.card)
  function paintHostCard(cam) {
    const box = $('#vHost');
    const h = cam.host;
    const c = h && h.card;
    box.hidden = !c;
    box.innerHTML = '';
    if (!c) return;
    const esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const initials = h.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    const icon = {
      tel: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
      dir: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
      site: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
    };
    const btn = (k, href, ext) => `<a class="hostcard__btn${k === 'site' ? ' hostcard__btn--main' : ''}" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${icon[k]}<span>${t('hc.' + (k === 'site' ? (c.btn || 'site') : k))}</span></a>`;
    const maps = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.maps || `${h.name} ${cam.name.el.split(' – ')[0]}`)}`;
    box.innerHTML = `
      <div class="hostcard__top">
        <span class="hostcard__logo" data-i="${esc(initials)}">${c.logo ? `<img data-src="${esc(c.logo)}" alt="" onerror="this.remove()">` : ''}</span>
        <div class="hostcard__txt">
          <small>${t('hc.label')}</small>
          <b>${esc(h.name)}</b>
          ${c.desc ? `<p>${esc(L(c.desc))}</p>` : ''}
        </div>
      </div>
      <div class="hostcard__btns">
        ${c.tel ? btn('tel', 'tel:' + c.tel, false) : ''}
        ${btn('dir', maps, true)}
        ${h.url ? btn('site', h.url, true) : ''}
      </div>`;
    // the logo comes from the host's own site: fetch it only after the stream has had its head start
    const img = box.querySelector('img[data-src]');
    if (img) setTimeout(() => { if (img.isConnected) img.src = img.dataset.src; }, 2500);
  }

  function stopMedia() {
    if (player) { player.destroy(); player = null; }
    clearInterval(viewerTimer);
    $('#vMedia').innerHTML = '';
  }

  function message(html) {
    const box = document.createElement('div');
    box.className = 'stage-msg';
    box.innerHTML = `<div>${html}</div>`;
    return box;
  }

  // Logo only on the still image, kept on the bottom-right corner of the picture itself
  // (object-fit: contain can leave black bars).
  function placeLogo() {
    const logo = $('#vLogo');
    const media = $('#vMedia');
    const el = media.querySelector(':scope > img');
    if (!el) { logo.hidden = true; return; }
    const stage = $('#vStage').getBoundingClientRect();
    const box = media.getBoundingClientRect();
    let w = box.width, h = box.height;
    const nw = el.naturalWidth, nh = el.naturalHeight;
    if (nw && nh) { const k = Math.min(w / nw, h / nh); w = nw * k; h = nh * k; }
    const size = Math.round(Math.min(80, Math.max(34, w * .07)));
    const gap = Math.round(Math.max(8, w * .018));
    logo.style.setProperty('--ls', size + 'px');
    logo.style.setProperty('--lr', Math.round(stage.right - (box.left + (box.width + w) / 2) + gap) + 'px');
    logo.style.setProperty('--lb', Math.round(stage.bottom - (box.top + (box.height + h) / 2) + gap) + 'px');
    logo.hidden = false;
  }

  function showTab(k) {
    tab = k;
    $$('#vTabs button').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === k));
    stopMedia();
    const media = $('#vMedia');
    const cam = current;

    if (k === 'live') {
      const video = document.createElement('video');
      video.muted = true; video.playsInline = true; video.autoplay = true; video.controls = true;
      // Show the latest still while the stream connects.
      if (snapOf(cam)) video.poster = bust(snapOf(cam));
      const loading = message(`<div class="spinner"></div><span>${t('v.loading')}</span>`);
      loading.classList.add('stage-msg--overlay');
      media.append(video, loading);
      player = playHls(video, cam.hls, {
        onPlay: () => { loading.remove(); setStatus(cam, 'on'); },
        onRetry: () => { const s = $('span', loading); if (s) s.textContent = t('v.retrying'); },
        onFail: () => {
          setStatus(cam, 'off');
          video.remove();
          loading.classList.remove('stage-msg--overlay');
          loading.innerHTML = `<div><strong>${t('v.fail')}</strong><br>${t('v.failHint')}<br>
            <button class="btn btn--ghost" type="button" data-act="retry">${t('v.retry')}</button>
            ${cam.windy ? `<button class="btn btn--primary" type="button" data-act="tl">${t('tab.timelapse')}</button>` : ''}
            ${cam.meteo ? `<a class="btn btn--ghost" href="${meteoUrl(cam)}" target="_blank" rel="noopener">meteolive.gr ↗</a>` : ''}</div>`;
          loading.addEventListener('click', (e) => {
            const act = e.target.dataset.act;
            if (act === 'retry') showTab('live');
            if (act === 'tl') showTab('timelapse');
          });
        }
      });
    } else if (k === 'timelapse') {
      const f = document.createElement('iframe');
      f.src = windyPlayer(cam.windy);
      f.title = `${L(cam.name)} – Windy time-lapse`;
      f.allow = 'autoplay; fullscreen';
      f.allowFullscreen = true;
      media.appendChild(f);
    } else {
      const img = document.createElement('img');
      img.alt = L(cam.name);
      const fallback = () => media.replaceChildren(message(`${t('v.noimg')}${cam.meteo ? `<br><a class="btn btn--ghost" href="${meteoUrl(cam)}" target="_blank" rel="noopener">meteolive.gr ↗</a>` : ''}`));
      img.onerror = () => {
        const alt = altSnapOf(cam);
        if (alt && !img.dataset.alt) { img.dataset.alt = '1'; img.src = bust(alt); } else fallback();
      };
      img.src = bust(snapOf(cam));
      media.appendChild(img);
      viewerTimer = setInterval(() => refreshImg(img, cam), REFRESH_MS);
    }
  }

  function openViewer(id, { push = true } = {}) {
    const cam = camById(id);
    if (!cam) return;
    current = cam;
    tab = tabsFor(cam)[0];
    fillViewerText(cam);
    if (!(cam.id in camStatus)) checkOne(cam); // opened before the first full check ran
    if (!viewer.open) {
      document.documentElement.classList.add('viewer-open');
      viewer.showModal();
      // focus the dialog itself, not the first tab (iPhone drew an orange ring around it)
      viewer.focus({ preventScroll: true });
    }
    showTab(tab);
    toViewerTop();
    if (push && location.hash !== '#cam/' + id) { history.pushState({ cam: id }, '', '#cam/' + id); pushedEntry = true; }
  }

  // Every camera opens at the very top, with the video in view. On phones the
  // whole body scrolls (on computers only the side text), so reset both, now
  // and once more after layout, since the old scroll survives closing.
  function toViewerTop() {
    const reset = () => { $('.viewer__body').scrollTop = 0; $('#vInfo').scrollTop = 0; };
    reset();
    requestAnimationFrame(reset);
  }

  function closeViewer({ pop = false } = {}) {
    stopMedia();
    if (viewer.open) viewer.close();
    document.documentElement.classList.remove('viewer-open');
    current = null;
    // Step back over the entry we added, so the phone's Back button doesn't
    // reopen the camera that was just closed.
    if (!pop && location.hash.startsWith('#cam/')) {
      if (pushedEntry) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    }
    pushedEntry = false;
  }

  function step(dir) {
    const list = visibleCams().length ? visibleCams() : CAMS;
    let i = list.findIndex((c) => c === current);
    if (i < 0) i = 0;
    const next = list[(i + dir + list.length) % list.length];
    openViewer(next.id, { push: false });
    history.replaceState({ cam: next.id }, '', '#cam/' + next.id);
  }

  // ── Share card with QR code ─────────────────────────────
  // The hero "Share" button shares the whole site, the viewer's share button
  // the open camera's own page. The QR library loads on first use.
  const SITE = 'https://northellaseyes.gr/';
  let shareUrl = '';
  let shareTitle = '';
  let qrLib = null;

  function loadQr() {
    if (window.qrcode) return Promise.resolve();
    qrLib = qrLib || new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = '/qr.js?v=20261009a';
      s.onload = ok;
      s.onerror = () => { qrLib = null; fail(); };
      document.head.appendChild(s);
    });
    return qrLib;
  }

  // Dark rounded modules on white, rounded finder eyes, a clear centre for the logo.
  function qrSvg(text) {
    const qr = window.qrcode(0, 'H');
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    const hole = Math.ceil(n * 0.24) | 1;
    const h0 = (n - hole) / 2;
    const inEye = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    const inHole = (r, c) => r >= h0 - 0.5 && r < h0 + hole && c >= h0 - 0.5 && c < h0 + hole;
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c) && !inEye(r, c) && !inHole(r, c)) d += `M${c + 0.08} ${r + 0.08}h0.84v0.84h-0.84z`;
      }
    }
    const eye = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.8" fill="none" stroke="currentColor"/>`
      + `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.9" class="qr__eye"/>`;
    return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" role="img" aria-label="QR"><path d="${d}" fill="currentColor" stroke="none"/>`
      + eye(0, 0) + eye(n - 7, 0) + eye(0, n - 7) + '</svg>';
  }

  function openShare(cam) {
    const dlg = $('#qr');
    const img = $('#qrImg');
    img.onerror = () => { img.hidden = true; };
    img.hidden = !cam;
    $('#qr').classList.toggle('qr--site', !cam);
    if (cam) {
      shareUrl = lang === 'en' ? `${SITE}en/cameras/${cam.id}/` : `${SITE}kameres/${cam.id}/`;
      shareTitle = `${L(cam.name)} · Northellas.eyes`;
      if (snapOf(cam)) img.src = bust(snapOf(cam)); else img.hidden = true;
      $('#qrTag').innerHTML = statusBadge(cam);
      $('#qrName').textContent = L(cam.name);
      const bits = [L(cam.area), t('regionShort.' + cam.region)];
      if (cam.alt) bits.push(`${num(cam.alt)} ${m()}`);
      $('#qrArea').textContent = bits.filter(Boolean).join(' · ');
    } else {
      shareUrl = lang === 'en' ? SITE + 'en/' : SITE;
      shareTitle = 'Northellas.eyes · ' + t('hero.t1') + ' ' + t('hero.t2');
      $('#qrTag').innerHTML = `<span class="badge badge--live"><i></i> ${t('card.live')}</span>`;
      $('#qrName').innerHTML = 'Northellas<b>.eyes</b>';
      $('#qrArea').textContent = `${CAMS.length} ${t('qr.site')}`;
    }
    $('#qrUrl').textContent = shareUrl.replace('https://', '').replace(/\/$/, '');
    $('#qrHint').textContent = t('qr.scan');
    $('#qrShareText').textContent = t('qr.share');
    $('#qrCopyText').textContent = t('qr.copy');
    const box = $('#qrCode');
    box.innerHTML = '<div class="spinner"></div>';
    const url = shareUrl;
    loadQr().then(() => { if (url === shareUrl) box.innerHTML = qrSvg(url); }).catch(() => { box.textContent = url; });
    if (!dlg.open) dlg.showModal();
    document.documentElement.classList.add('qr-open');
  }

  async function copyShare() {
    // The popup sits above the toast, so the copy button itself confirms.
    try { await navigator.clipboard.writeText(shareUrl); } catch { return; }
    const el = $('#qrCopyText');
    el.textContent = '✓ ' + t('qr.copied');
    clearTimeout(copyShare.t);
    copyShare.t = setTimeout(() => { el.textContent = t('qr.copy'); }, 2200);
  }

  function initShare() {
    const dlg = $('#qr');
    $('#qrClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => document.documentElement.classList.remove('qr-open'));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    $('#qrCopy').addEventListener('click', copyShare);
    $('#qrShare').addEventListener('click', async () => {
      if (navigator.share) {
        try { await navigator.share({ title: shareTitle, url: shareUrl }); } catch { /* cancelled */ }
      } else copyShare();
    });
  }

  // ── Screenshot button: the current picture with the logo, camera name and time ──
  // Live video: the frame on screen when the page plays it through hls.js; the phone's
  // own player can't be read, so a hidden second copy of the stream gives the frame.
  // Still image / time-lapse: the camera's latest image, fetched through /snap.
  let shotUrl = null;
  let shotFile = null;
  let shotBusy = false;
  const loadImage = (src) => new Promise((ok, fail) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => ok(im);
    im.onerror = fail;
    im.src = src;
  });
  // a frame can be used only if the canvas is not tainted and the picture is not black
  function frameOk(src, w, h) {
    if (!w || !h) return false;
    try {
      const c = document.createElement('canvas');
      c.width = 16; c.height = 9;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(src, 0, 0, 16, 9);
      const d = g.getImageData(0, 0, 16, 9).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
      return sum > 16 * 9 * 3 * 6;
    } catch { return false; }
  }
  // a hidden copy of the stream that the page itself decodes, so its frames are readable
  function streamFrame(url, ms = 12000) {
    return new Promise((ok, fail) => {
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.autoplay = true;
      v.crossOrigin = 'anonymous';
      v.disableRemotePlayback = true;
      v.setAttribute('aria-hidden', 'true');
      v.style.cssText = 'position:fixed;left:0;top:0;width:4px;height:4px;opacity:.01;pointer-events:none';
      let hls = null;
      let over = false;
      const end = (res) => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (res) ok(res); else fail();
        setTimeout(() => { if (hls) hls.destroy(); v.removeAttribute('src'); try { v.load(); } catch { /* noop */ } v.remove(); }, 0);
      };
      const timer = setTimeout(() => end(null), ms);
      const grab = () => {
        if (over) return;
        if (!v.videoWidth) { setTimeout(grab, 200); return; }
        const c = document.createElement('canvas');
        c.width = v.videoWidth; c.height = v.videoHeight;
        try {
          c.getContext('2d').drawImage(v, 0, 0);
          if (frameOk(c, c.width, c.height)) end(c); else setTimeout(grab, 400);
        } catch { end(null); }
      };
      v.addEventListener('playing', () => setTimeout(grab, 300), { once: true });
      document.body.appendChild(v);
      const mse = window.MediaSource || window.ManagedMediaSource;
      if (mse) {
        loadHlsJs().then(() => {
          if (over) return;
          hls = new window.Hls({ lowLatencyMode: false, liveSyncDurationCount: 2, maxBufferLength: 6, capLevelToPlayerSize: false });
          hls.on(window.Hls.Events.ERROR, (_, d) => { if (d.fatal) end(null); });
          hls.on(window.Hls.Events.MANIFEST_PARSED, () => { v.play().catch(() => {}); });
          hls.loadSource(url);
          hls.attachMedia(v);
        }, () => end(null));
      } else if (v.canPlayType('application/vnd.apple.mpegurl')) {
        v.src = url;
        v.play().catch(() => {});
      } else end(null);
    });
  }
  async function stillFrame(cam) {
    const srcs = [snapOf(cam), altSnapOf(cam)].filter(Boolean);
    for (const s of srcs) {
      try {
        const im = await loadImage('/snap?u=' + encodeURIComponent(bust(s)));
        if (im.naturalWidth) return im;
      } catch { /* try the next one */ }
    }
    return null;
  }
  async function captureSource(cam) {
    if (tab === 'live' && cam.hls) {
      const v = $('#vMedia video');
      if (v && v.readyState >= 2 && frameOk(v, v.videoWidth, v.videoHeight)) return { src: v, w: v.videoWidth, h: v.videoHeight };
      try { const c = await streamFrame(cam.hls); return { src: c, w: c.width, h: c.height }; } catch { /* fall back to the still */ }
    }
    if (tab === 'image') {
      const im = $('#vMedia > img');
      if (im && im.complete && frameOk(im, im.naturalWidth, im.naturalHeight)) return { src: im, w: im.naturalWidth, h: im.naturalHeight };
    }
    const im = await stillFrame(cam);
    return im ? { src: im, w: im.naturalWidth, h: im.naturalHeight, still: tab === 'live' } : null;
  }
  async function composeShot(cam, { src, w, h }) {
    const k = Math.min(1, 1920 / w);
    const W = Math.round(w * k), H = Math.round(h * k);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0, W, H);
    const u = Math.max(W, H * 16 / 9) / 100; // one hundredth of a 16:9 width
    // caption band at the bottom
    const band = Math.round(u * 9);
    const grad = g.createLinearGradient(0, H - band * 1.6, 0, H);
    grad.addColorStop(0, 'rgba(7,13,26,0)');
    grad.addColorStop(1, 'rgba(7,13,26,.78)');
    g.fillStyle = grad;
    g.fillRect(0, H - band * 1.6, W, band * 1.6);
    try { await document.fonts.load(`700 ${Math.round(u * 3)}px "Noto Serif Display"`); await document.fonts.load(`500 ${Math.round(u * 2)}px Commissioner`); } catch { /* system font */ }
    const now = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    const when = `${p2(now.getDate())}.${p2(now.getMonth() + 1)}.${now.getFullYear()} · ${p2(now.getHours())}:${p2(now.getMinutes())}`;
    const logoS = Math.round(u * 8);
    const gap = Math.round(u * 2.2);
    const maxText = W - gap * 3 - logoS;
    g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = u * .8;
    g.fillStyle = '#fff';
    g.font = `700 ${Math.round(u * 3)}px "Noto Serif Display", Georgia, serif`;
    g.fillText(L(cam.name), gap, H - gap - u * 2.6, maxText);
    g.fillStyle = '#cdd6ec';
    g.font = `500 ${Math.round(u * 1.9)}px Commissioner, system-ui, sans-serif`;
    g.fillText(`${when} · northellaseyes.gr`, gap, H - gap, maxText);
    // logo bottom-right, like on the still picture in the viewer
    try {
      const logo = await loadImage('/img/logo-256.webp');
      const x = W - gap - logoS, y = H - gap - logoS, r = logoS / 2;
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = u * 1.2;
      g.globalAlpha = .92;
      g.beginPath(); g.arc(x + r, y + r, r + u * .35, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      g.shadowBlur = 0;
      g.save(); g.beginPath(); g.arc(x + r, y + r, r, 0, Math.PI * 2); g.clip();
      g.drawImage(logo, x, y, logoS, logoS);
      g.restore();
      g.globalAlpha = 1;
    } catch { /* no logo */ }
    return new Promise((ok) => c.toBlob(ok, 'image/jpeg', .92));
  }
  async function takeShot() {
    const cam = current;
    if (!cam || shotBusy) return;
    shotBusy = true;
    const btn = $('#vShot');
    btn.classList.add('is-busy');
    const dlg = $('#shot');
    const img = $('#shotImg');
    const note = $('#shotNote');
    $('#shotTitle').textContent = t('shot.title');
    $('#shotSaveText').textContent = t('shot.save');
    $('#shotHint').textContent = t(IOS ? 'shot.hintIos' : 'shot.hint');
    img.hidden = true;
    $('#shotSave').disabled = true;
    note.textContent = t('shot.wait');
    note.hidden = false;
    if (!dlg.open) dlg.showModal();
    try {
      const s = await captureSource(cam);
      if (current !== cam || !dlg.open) return;
      const blob = s && await composeShot(cam, s);
      if (!blob) throw new Error('no frame');
      const d = new Date();
      const p2 = (n) => String(n).padStart(2, '0');
      const name = `northellaseyes-${cam.id}-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}.jpg`;
      if (shotUrl) URL.revokeObjectURL(shotUrl);
      shotUrl = URL.createObjectURL(blob);
      shotFile = new File([blob], name, { type: 'image/jpeg' });
      img.src = shotUrl;
      img.alt = L(cam.name);
      img.hidden = false;
      note.textContent = s.still ? t('shot.still') : '';
      note.hidden = !s.still;
      $('#shotSave').disabled = false;
      // Android: one tap is enough, the photo is saved right away
      if (ANDROID) saveShot();
    } catch {
      note.textContent = t('shot.fail');
    } finally {
      shotBusy = false;
      btn.classList.remove('is-busy');
    }
  }
  const ANDROID = /Android/i.test(navigator.userAgent);
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  // iPhone/iPad: only the system sheet («Save Image») can put a picture in Photos; everywhere else it downloads
  async function saveShot() {
    if (!shotFile) return;
    const data = { files: [shotFile], title: shotFile.name };
    if (IOS && navigator.canShare && navigator.canShare(data)) {
      try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = shotUrl;
    a.download = shotFile.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (ANDROID) $('#shotHint').textContent = '✓ ' + t('shot.saved');
  }
  function initShot() {
    const dlg = $('#shot');
    $('#vShot').addEventListener('click', takeShot);
    $('#shotClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    $('#shotSave').addEventListener('click', saveShot);
  }

  function toast(text) {
    const el = $('#toast');
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove('is-on'), 2200);
  }

  // ── Camera map (Leaflet, loaded only when the map scrolls near) ──
  const LEAFLET = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
  const GMAP = 'https://www.google.com/maps/d/viewer?mid=1-yr85x4If6XcXrupLkTw4G6AQViai84';
  const touch = matchMedia('(hover: none)').matches;
  let camMap = null;
  let mapSwitch = null;
  const mapPins = [];

  function loadLeaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    // Wait for the stylesheet as well, so the map never lays out unstyled.
    const css = new Promise((resolve, reject) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET + 'leaflet.min.css';
      link.onload = resolve;
      link.onerror = reject;
      document.head.append(link);
    });
    const js = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = LEAFLET + 'leaflet.min.js';
      script.onload = () => (window.L && window.L.map ? resolve(window.L) : reject());
      script.onerror = reject;
      document.head.append(script);
    });
    return Promise.all([js, css]).then(([Lf]) => Lf);
  }

  function pinIcon(Lf, cam) {
    const live = cam.stillOnly ? ' pin--still' : (cam.hls ? ' pin--live' : '') + (camStatus[cam.id] === 'off' ? ' pin--off' : '');
    const beam = cam.dir != null ? `<i class="pin__beam" style="transform: rotate(${cam.dir}deg)"></i>` : '';
    return Lf.divIcon({
      className: 'pin' + live,
      html: `${beam}<i class="pin__dot"></i>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -10],
      tooltipAnchor: [10, 0]
    });
  }

  function pinLabel(cam) {
    return L(cam.name).split(' – ')[0];
  }

  function pinPopup(cam) {
    const box = document.createElement('div');
    box.className = 'mpop';
    const src = snapOf(cam);
    box.innerHTML = `
      ${src ? '<div class="mpop__img"><img alt=""></div>' : ''}
      <strong class="mpop__name">${L(cam.name)}</strong>
      <span class="mpop__area">${L(cam.area)}${cam.hls ? ` · <b class="mpop__live">LIVE</b>` : ''}</span>
      <button class="mpop__open" type="button">${t('map.open')}</button>`;
    if (src) loadImg($('img', box), cam);
    $('.mpop__open', box).addEventListener('click', () => openViewer(cam.id));
    return box;
  }

  function buildMap(Lf) {
    const box = $('#camMap');
    box.replaceChildren();
    const map = Lf.map(box, {
      zoomSnap: 0.25,
      scrollWheelZoom: false,
      dragging: !touch,
      attributionControl: true,
      maxBounds: [[38.6, 19.0], [42.6, 28.4]],
      maxBoundsViscosity: 0.8,
      minZoom: 6,
      maxZoom: 16
    });
    // Esri basemaps need no API key. Satellite by default; the switch remembers the choice.
    const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    const tiles = (path, opts = {}) => Lf.tileLayer(`${esri}${path}/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 16, ...opts });
    const credit = 'Tiles &copy; <a href="https://www.esri.com">Esri</a>';
    const styles = {
      sat: Lf.layerGroup([
        tiles('World_Imagery', { attribution: `${credit}, Maxar, Earthstar Geographics` }),
        tiles('Reference/World_Boundaries_and_Places', { pane: 'shadowPane' })
      ]),
      topo: tiles('World_Topo_Map', { attribution: `${credit}, HERE, Garmin, &copy; OpenStreetMap contributors` }),
      dark: Lf.layerGroup([
        tiles('Canvas/World_Dark_Gray_Base', { attribution: `${credit}, HERE, Garmin, &copy; OpenStreetMap contributors` }),
        tiles('Canvas/World_Dark_Gray_Reference', { pane: 'shadowPane' })
      ])
    };
    const saved = store.get('nhe-map');
    let style = Object.hasOwn(styles, saved) ? saved : 'sat';
    styles[style].addTo(map);
    const switcher = Lf.control({ position: 'topright' });
    switcher.onAdd = () => {
      const el = Lf.DomUtil.create('div', 'mapstyle');
      Lf.DomEvent.disableClickPropagation(el);
      const draw = () => {
        el.innerHTML = Object.keys(styles).map((k) =>
          `<button type="button" data-k="${k}" class="${k === style ? 'is-on' : ''}">${t('map.style.' + k)}</button>`).join('');
      };
      el.addEventListener('click', (e) => {
        const k = e.target.closest('button')?.dataset.k;
        if (!k || k === style) return;
        map.removeLayer(styles[style]);
        style = k;
        styles[style].addTo(map);
        store.set('nhe-map', style);
        draw();
      });
      draw();
      el.redraw = draw;
      return el;
    };
    switcher.addTo(map);
    mapSwitch = switcher;
    mapWeather(Lf, map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    const placed = CAMS.filter((c) => c.ll);
    placed.forEach((cam) => {
      const mk = Lf.marker(cam.ll, { icon: pinIcon(Lf, cam), title: L(cam.name), riseOnHover: true }).addTo(map);
      mk.bindTooltip(pinLabel(cam), { direction: 'right', className: 'pin-label', permanent: true, opacity: 1 });
      mk.on('click', () => {
        // Pins sitting on top of each other: zoom in first so the right one can be picked.
        const at = map.latLngToContainerPoint(cam.ll);
        const crowded = mapPins.some((o) => o.cam !== cam && map.latLngToContainerPoint(o.cam.ll).distanceTo(at) < 22);
        if (crowded && map.getZoom() < 12) { map.closePopup(); map.flyTo(cam.ll, Math.min(map.getZoom() + 2.5, 14), { duration: 0.6 }); return; }
        Lf.popup({ className: 'mpop-wrap', maxWidth: 240, minWidth: 200, autoPanPadding: [20, 70] })
          .setLatLng(cam.ll).setContent(pinPopup(cam)).openOn(map);
      });
      mapPins.push({ mk, cam });
    });
    const fit = () => map.fitBounds(Lf.latLngBounds(placed.map((c) => c.ll)), { padding: [24, 24] });
    fit();
    const labels = () => box.classList.toggle('cammap--labels', map.getZoom() >= 8.5);
    map.on('zoomend', labels);
    labels();
    // On phones one finger scrolls the page; tapping the map unlocks dragging.
    if (touch) {
      $('#mapHint').dataset.i18n = 'map.hintTouch';
      $('#mapHint').textContent = t('map.hintTouch');
      map.on('click', () => { map.dragging.enable(); box.classList.add('is-active'); });
      map.on('popupopen zoomstart', () => { map.dragging.enable(); box.classList.add('is-active'); });
    }
    addEventListener('resize', () => map.invalidateSize());
    camMap = map;
  }

  // ── Rain radar + lightning over the camera map ──
  // Radar: RainViewer (free, past 2 h in 10-min frames, tiles up to zoom 7, stretched above that).
  // Lightning: EUMETSAT's MTG Lightning Imager (geostationary satellite), Accumulated Flash Area, every 5 min.
  const RADAR_JSON = 'https://api.rainviewer.com/public/weather-maps.json';
  const LI_WMS = 'https://view.eumetsat.int/geoserver/wms';
  let wxCtl = null;
  let mapWxRepaint = null; // set once the map is up; weather updates repaint the station pins
  function mapWeather(Lf, map) {
    map.createPane('wxPane').style.zIndex = 350; // above the basemap and its labels, under the pins
    map.createPane('stPane').style.zIndex = 620; // weather-station pins sit above the camera pins' beams
    let saved = {};
    try { saved = JSON.parse(store.get('nhe-map-wx') || '{}'); } catch { /* keep defaults */ }
    const on = { radar: true, bolt: true, st: true, ...saved };
    const state = { radar: { layer: null, time: null, fail: false }, bolt: { layer: null, time: null, fail: false }, st: { layer: null } };
    const hm = (d) => d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Athens' });

    function radar() {
      if (!on.radar) return;
      getJson(RADAR_JSON).then((d) => {
        const past = d.radar && d.radar.past;
        const f = past && past[past.length - 1];
        if (!f) throw new Error('no frame');
        const url = `${d.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`;
        const old = state.radar.layer;
        const layer = Lf.tileLayer(url, { pane: 'wxPane', opacity: .75, maxNativeZoom: 7, maxZoom: 16, attribution: '<a href="https://www.rainviewer.com/" target="_blank" rel="noopener">RainViewer</a>' });
        if (on.radar) layer.addTo(map);
        if (old) layer.once('load', () => map.removeLayer(old));
        state.radar = { layer, time: new Date(f.time * 1000), fail: false };
        draw();
      }).catch(() => { state.radar.fail = true; draw(); });
    }
    function bolt() {
      if (!on.bolt) return;
      // the newest 5-minute image (the server picks the latest time); the stamp only busts the cache
      const stamp = Math.floor(Date.now() / 300000);
      state.bolt.fail = false;
      if (state.bolt.layer) state.bolt.layer.setParams({ _t: stamp });
      else {
        state.bolt.layer = Lf.tileLayer.wms(LI_WMS, {
          layers: 'mtg_fd:li_afa', format: 'image/png', transparent: true, version: '1.3.0', pane: 'wxPane', opacity: .95, _t: stamp,
          attribution: '<a href="https://view.eumetsat.int/" target="_blank" rel="noopener">EUMETSAT</a>'
        });
        state.bolt.layer.on('tileerror', () => { state.bolt.fail = true; draw(); });
        state.bolt.layer.addTo(map);
      }
      state.bolt.time = new Date(stamp * 300000);
      draw();
    }
    // The network's own weather stations (Weathercloud): a thermometer pin with the latest temperature.
    function paintStations() {
      if (state.st.layer) map.removeLayer(state.st.layer);
      const g = Lf.layerGroup();
      STATIONS.filter((s) => s.ll).forEach((s) => {
        const v = stWx[s.code];
        const temp = v && typeof v.temp === 'number' ? deg(v.temp, 1) : '–';
        const mk = Lf.marker(s.ll, {
          pane: 'stPane', title: L(s.name), riseOnHover: true,
          icon: Lf.divIcon({ className: 'pin pin--st', html: '<i class="pin__dot"></i>', iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -10] })
        });
        mk.bindPopup(() => {
          const box = document.createElement('div');
          box.className = 'mpop mpop--st';
          const href = `https://app.weathercloud.net/d${s.code}`;
          box.innerHTML = `<span class="mpop__area">${t('map.st.own')}</span><strong class="mpop__name">${L(s.name)}</strong>`
            + `<span class="mpop__temp">${temp}</span>`
            + `<a class="mpop__sticker" href="${href}" target="_blank" rel="noopener"><img src="https://app.weathercloud.net/device/sticker/${s.code}" alt="Weathercloud ${L(s.name)}" loading="lazy"></a>`
            + `<a class="mpop__open" href="${href}" target="_blank" rel="noopener">${t('map.st.more')} ↗</a>`;
          return box;
        }, { className: 'mpop-wrap', maxWidth: 260, minWidth: 220, autoPanPadding: [20, 70] });
        mk.addTo(g);
      });
      state.st.layer = g;
      if (on.st) g.addTo(map);
    }
    mapWxRepaint = () => { paintStations(); };

    function toggle(k) {
      on[k] = !on[k];
      store.set('nhe-map-wx', JSON.stringify(on));
      const l = state[k].layer;
      if (on[k]) { if (l) l.addTo(map); ({ radar, bolt, st: paintStations })[k](); } else if (l) map.removeLayer(l);
      draw();
    }
    let el;
    function draw() {
      if (!el) return;
      const row = (k, icon) => {
        const st = state[k];
        const note = !on[k] || k === 'st' ? '' : st.fail ? '✕' : k === 'bolt' ? t('map.wx.live') : st.time ? hm(st.time) : '…';
        return `<button type="button" data-k="${k}" class="${on[k] ? 'is-on' : ''}" aria-pressed="${on[k]}"${st.fail && on[k] ? ` title="${t('map.wx.none')}"` : ''}>${icon}<span>${t('map.wx.' + k)}</span>${note ? `<small>${note}</small>` : ''}</button>`;
      };
      el.innerHTML = row('radar', '<i class="mapwx__rain"></i>') + row('bolt', '<i class="mapwx__bolt"></i>') + row('st', '<i class="mapwx__st"></i>');
    }
    // the layer switches sit under the map (not on it), so nothing covers the map or its buttons
    el = document.getElementById('mapWx') || document.createElement('div');
    el.id = 'mapWx';
    el.className = 'mapwx mapwx--below';
    if (!el.parentNode) map.getContainer().after(el);
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (k) toggle(k); });
    draw();
    wxCtl = draw;
    radar();
    bolt();
    paintStations();
    setInterval(() => { if (document.visibilityState === 'visible') { radar(); bolt(); } }, 5 * 60 * 1000);
  }

  function mapLang() {
    mapPins.forEach(({ mk, cam }) => {
      mk.setTooltipContent(pinLabel(cam));
      mk.getElement()?.setAttribute('title', L(cam.name));
    });
    camMap.closePopup();
    mapSwitch?.getContainer()?.redraw?.();
    wxCtl?.();
  }

  function mapFailed() {
    const box = $('#camMap');
    box.classList.add('cammap--fail');
    box.innerHTML = `<a class="cammap__msg" href="${GMAP}" target="_blank" rel="noopener">${t('map.fail')} ↗</a>`;
  }

  function initMap() {
    const box = $('#camMap');
    if (!box) return;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      loadLeaflet().then(buildMap).catch(mapFailed);
    };
    if (!('IntersectionObserver' in window)) { start(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { io.disconnect(); start(); }
    }, { rootMargin: '400px' });
    io.observe(box);
  }

  // ── Lazy third-party embeds ─────────────────────────────
  function loadEmbed(box) {
    if (box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const f = document.createElement('iframe');
    f.src = box.dataset.src;
    f.title = box.dataset.title || '';
    f.loading = 'lazy';
    f.allowFullscreen = true;
    box.replaceChildren(f);
  }

  // ── Motion ──────────────────────────────────────────────
  let revealIO = null;
  function lazyNewsPhoto() {
    const box = $('#news');
    if (!box) return;
    if (!('IntersectionObserver' in window)) { box.classList.add('is-near'); return; }
    const io = new IntersectionObserver((en) => { if (en.some((e) => e.isIntersecting)) { io.disconnect(); box.classList.add('is-near'); } }, { rootMargin: '800px 0px' });
    io.observe(box);
  }

  function observeReveals() {
    const items = $$('.reveal:not(.in)');
    if (!('IntersectionObserver' in window) || reduced) { items.forEach((el) => el.classList.add('in')); return; }
    if (!revealIO) {
      revealIO = new IntersectionObserver((entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        revealIO.unobserve(en.target);
        if (en.target.dataset.count != null || en.target.querySelector('[data-count]')) countUp(en.target);
      }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    }
    items.forEach((el) => revealIO.observe(el));
  }

  function countUp(root) {
    $$('[data-count]', root).forEach((el) => {
      const target = +el.dataset.count;
      if (reduced) { el.textContent = target; return; }
      const from = target > 1000 ? target - 120 : 0;
      const t0 = performance.now();
      const dur = 1600;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(from + (target - from) * e);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  function starfield() {
    const c = $('#stars');
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let w, h, stars = [], shoot = null, running = true, dpr = Math.min(devicePixelRatio || 1, 2);
    function size() {
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / 2600);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h * .8,
        r: Math.random() * 1.2 + .2, a: Math.random(), s: Math.random() * .02 + .004
      }));
    }
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.a += s.s;
        const o = .35 + Math.abs(Math.sin(s.a)) * .65;
        ctx.globalAlpha = o * (1 - s.y / (h * .9));
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!shoot && Math.random() < .004) shoot = { x: Math.random() * w * .7 + w * .2, y: Math.random() * h * .3, l: 0 };
      if (shoot) {
        shoot.l += 1;
        const len = 90, x = shoot.x - shoot.l * 7, y = shoot.y + shoot.l * 3;
        const g = ctx.createLinearGradient(x, y, x + len, y - len * .43);
        g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = Math.max(0, 1 - shoot.l / 45);
        ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y - len * .43); ctx.stroke();
        if (shoot.l > 45) shoot = null;
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    size();
    addEventListener('resize', size);
    if (reduced) { frame(); running = false; return; }
    new IntersectionObserver(([en]) => {
      const was = running;
      running = en.isIntersecting && !document.hidden;
      if (running && !was) requestAnimationFrame(frame);
    }).observe($('#hero'));
    requestAnimationFrame(frame);
  }

  function parallax() {
    const layers = [['.range--4', .08], ['.range--3', .16], ['.fog--1', .22], ['.range--2', .26], ['.range--1', .34]]
      .map(([s, f]) => [$(s), f]).filter(([el]) => el);
    let mx = 0, sy = 0, ticking = false;
    const apply = () => {
      ticking = false;
      layers.forEach(([el, f]) => { el.style.translate = `${-mx * f * 40}px ${sy * f}px`; });
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } };
    addEventListener('scroll', () => { sy = Math.min(scrollY, innerHeight); req(); }, { passive: true });
    if (finePointer) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; req(); }, { passive: true });
  }

  function onScroll() {
    const top = $('#top');
    const bar = $('#progress');
    const tl = $('#timeline');
    let ticking = false;
    const run = () => {
      ticking = false;
      const y = scrollY;
      top.classList.toggle('scrolled', y > 30);
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      const r = tl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height));
      tl.style.setProperty('--p', p.toFixed(3));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    requestAnimationFrame(run);

    const links = $$('#nav a');
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) io.observe(s); });
  }

  function magnetic() {
    if (!finePointer || reduced) return;
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .25}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  function clock() {
    const tick = () => {
      const time = new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Athens' });
      $('#clock').textContent = (lang === 'el' ? 'Ελλάδα ' : 'Greece ') + time;
    };
    tick();
    setInterval(tick, 15000);
  }

  // ── ΕΜΥ warnings ────────────────────────────────────────
  // A bar under the top menu, only while ΕΜΥ has a yellow/orange/red warning for a region
  // where we have cameras. Tapping it opens the details. ?emy=demo shows a sample.
  const EMY_URL = '/warnings';
  const EMY_MS = 10 * 60 * 1000;
  // Which of the ΕΜΥ (Meteoalarm) regions each camera falls in.
  const EMY_AREA = {
    GR006: ['psarades', 'kastoria', 'kastorialake', 'nestorio', 'florina', 'xinonero', 'kastania', 'neraida'],
    GR007: ['fotina', 'panteleimonas', 'platamonas', 'katerini', 'litochoro', 'litochoroplateia', 'nokat', 'neoiporoi', 'makrigialos', 'naousa',
      'derveni', 'noth', 'kerkini', 'liti', 'afytos', 'palaiochori', 'ouranoupoli', 'agiosathanasios'],
    GR004: ['alexfaros', 'alexport', 'soufli', 'dikaia']
  };
  const escapeHtml = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const emyDemo = /[?&]emy=demo\b/.test(location.search);
  let emyList = [];
  let lastEmy = 0;

  function emySample() {
    const h = 3600 * 1000;
    const at = (ms) => new Date(Math.floor((Date.now() + ms) / h) * h).toISOString();
    return [
      { area: 'GR006', level: 3, type: 2, onset: at(-2 * h), expires: at(20 * h),
        text: { el: 'Χιονοπτώσεις κατά τόπους ισχυρές, κυρίως στα ορεινά και ημιορεινά. Πιθανά προβλήματα στις μετακινήσεις. Ενημερωθείτε πριν ταξιδέψετε.',
          en: 'Locally heavy snowfall, mainly over mountains and hills. Travel disruption is possible. Check conditions before you travel.' } },
      { area: 'GR007', level: 2, type: 3, onset: at(1 * h), expires: at(12 * h),
        text: { el: 'Τοπικές καταιγίδες, κυρίως στα δυτικά και βόρεια. ΕΝΗΜΕΡΩΘΕΙΤΕ. Ιδιαίτερη προσοχή σε εκτεθειμένες περιοχές, όπως τα βουνά, τα δάση και όλοι οι ανοιχτοί χώροι.',
          en: 'Locally thunderstorms, mainly in the west and north. BE AWARE. Take care in exposed places such as mountains, forests and all open areas.' } },
      { area: 'GR007', level: 2, type: 1, onset: at(4 * h), expires: at(18 * h),
        text: { el: 'Τοπικά θυελλώδεις άνεμοι έντασης 8 μποφόρ κυρίως στα θαλάσσια και παραθαλάσσια. ΕΝΗΜΕΡΩΘΕΙΤΕ για παρασυρόμενα αντικείμενα.',
          en: 'Locally gale force 8 winds, mainly at sea and on the coast. BE AWARE of flying debris.' } }
    ];
  }

  const emyWhen = (iso) => new Date(iso).toLocaleString(locale(), {
    timeZone: 'Europe/Athens', weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
  });
  const emyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.01"/></svg>';
  const emyKey = () => emyList.map((w) => `${w.area}${w.type}${w.level}${w.onset}`).join('|');
  const emySpan = (from, to) => (Date.parse(from) > Date.now()
    ? `${t('emy.from')} ${emyWhen(from)} ${t('emy.until')} ${emyWhen(to)}`
    : `${t('emy.untilCap')} ${emyWhen(to)}`);

  // One group per region; back-to-back periods of the same kind become one line at the higher level.
  function emyGroups() {
    const areas = new Map();
    emyList.forEach((w) => {
      if (!areas.has(w.area)) areas.set(w.area, []);
      const rows = areas.get(w.area);
      const prev = rows.find((r) => r.type === w.type && Date.parse(w.onset) <= Date.parse(r.expires) && Date.parse(w.expires) >= Date.parse(r.onset));
      if (!prev) { rows.push({ ...w, texts: [w.text] }); return; }
      prev.level = Math.max(prev.level, w.level);
      if (Date.parse(w.onset) < Date.parse(prev.onset)) prev.onset = w.onset;
      if (Date.parse(w.expires) > Date.parse(prev.expires)) prev.expires = w.expires;
    });
    return [...areas].map(([area, rows]) => {
      rows.sort((a, b) => b.level - a.level || Date.parse(a.onset) - Date.parse(b.onset));
      return {
        area, rows, level: rows[0].level,
        onset: rows.map((r) => r.onset).sort()[0],
        expires: rows.map((r) => r.expires).sort().pop()
      };
    }).sort((a, b) => b.level - a.level || (EMY_AREA[b.area] || []).length - (EMY_AREA[a.area] || []).length);
  }
  const emyKinds = (g) => [...new Set(g.rows.map((r) => r.type))].map((k, i) => (i ? t('emy.t' + k).toLowerCase() : t('emy.t' + k))).join(', ');

  function renderEmy() {
    const bar = $('#emyBar');
    let hidden = false;
    try { hidden = !emyDemo && sessionStorage.getItem('nhe-emy-hide') === emyKey(); } catch { /* noop */ }
    const groups = emyGroups();
    const show = groups.length > 0 && !hidden;
    bar.hidden = !show;
    document.documentElement.classList.toggle('has-emy', show);
    if (show) {
      const top = groups[0];
      const rest = groups.length - 1;
      bar.dataset.level = top.level;
      $('#emyText').innerHTML = `<b>${t('emy.c' + top.level)}<span class="emybar__area"> ${t('emy.word')}</span></b> · <span>${emyKinds(top)}</span><span class="emybar__area"> · ${t('emy.' + top.area)}</span>`;
      $('#emyRest').hidden = !rest;
      $('#emyRest').innerHTML = rest ? `+${rest}<span class="emybar__area"> ${t(rest > 1 ? 'emy.areas' : 'emy.area1')}</span>` : '';
      $('#emyMore').textContent = t('emy.more');
    }
    if (viewer.open && current) paintViewerEmy();
  }

  function paintViewerEmy() {
    const el = $('#vEmy');
    const g = current && emyGroups().find((x) => (EMY_AREA[x.area] || []).includes(current.id));
    el.hidden = !g;
    if (!g) return;
    el.dataset.level = g.level;
    el.innerHTML = `${emyIcon}<span><b>${t('emy.lvl' + g.level)}</b> ${emyKinds(g).toLowerCase()} · ${emySpan(g.onset, g.expires).toLowerCase()}</span>`;
  }

  function openEmy() {
    const dlg = $('#emy');
    $('#emyTitle').textContent = t('emy.title');
    $('#emyNote').textContent = emyDemo ? t('emy.demo') : '';
    $('#emyNote').hidden = !emyDemo;
    $('#emySource').textContent = t('emy.source');
    $('#emyHide').textContent = t('emy.hide');
    $('#emyList').innerHTML = emyGroups().map((g) => {
      const cams = (EMY_AREA[g.area] || []).map(camById).filter(Boolean);
      return `<li class="emy__item" data-level="${g.level}">
        <div class="emy__head">${emyIcon}<div><b>${t('emy.lvl' + g.level)}</b><strong>${t('emy.' + g.area)}</strong></div></div>
        ${g.rows.map((r) => `<div class="emy__row" data-level="${r.level}">
          <p class="emy__kind"><i></i><b>${t('emy.t' + r.type)}</b> <span>${emySpan(r.onset, r.expires)}</span></p>
          ${r.texts.map((x) => (L(x) ? `<p class="emy__text">${escapeHtml(L(x))}</p>` : '')).join('')}
        </div>`).join('')}
        ${cams.length ? `<p class="emy__camsh">${t('emy.cams')}</p><div class="emy__cams">${cams.map((c) => `<button type="button" data-cam="${c.id}">${escapeHtml(L(c.name))}</button>`).join('')}</div>` : ''}
      </li>`;
    }).join('');
    if (!dlg.open) dlg.showModal();
  }

  // ── «Προσθήκη κάμερας»: proposal form, sent by email through Web3Forms (no server of our own needed).
  const PROPOSE_TO = 'northellas.eyes@gmail.com';
  // Web3Forms access key (public by design; the recipient address is set in the Web3Forms dashboard).
  const W3F_KEY = 'fe1ff380-cab9-40bf-b964-824eb88440ca';
  function initPropose() {
    const dlg = $('#propose');
    if (!dlg) return;
    const form = $('#prForm');
    const status = $('#prStatus');
    const send = $('#prSend');
    const say = (html, ok) => { status.hidden = false; status.className = 'propose__status ' + (ok ? 'is-ok' : 'is-err'); status.innerHTML = html; };
    const open = (e) => {
      if (e) e.preventDefault();
      $('#burger').setAttribute('aria-expanded', 'false');
      $('#nav').classList.remove('is-open');
      if (!dlg.open) dlg.showModal();
    };
    $$('a[href="#protasi"]').forEach((a) => a.addEventListener('click', open));
    $('#prClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { if (location.hash === '#protasi') history.replaceState(null, '', location.pathname + location.search); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      if (f._honey) return; // a bot filled the hidden field
      if (!f.name.trim() || !f.place.trim() || !(f.phone.trim() || f.email.trim())) { say(t('pr.need')); return; }
      send.disabled = true;
      const label = $('span', send).textContent;
      $('span', send).textContent = t('pr.sending');
      try {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 25000);
        const r = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          signal: ctl.signal,
          body: JSON.stringify({
            access_key: W3F_KEY,
            subject: `Πρόταση νέας κάμερας: ${f.place}`,
            from_name: 'northellaseyes.gr',
            ...(f.email ? { replyto: f.email } : {}),
            'Ονοματεπώνυμο': f.name, 'Τηλέφωνο': f.phone, 'Email': f.email, 'Επιχείρηση': f.business, 'Τοποθεσία': f.place, 'Μήνυμα': f.message,
            'Γλώσσα': lang, 'Σελίδα': location.origin + location.pathname
          })
        });
        clearTimeout(timer);
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.success) throw new Error(d.message || r.status);
        form.reset();
        say(t('pr.ok'), true);
      } catch (err) {
        const why = String((err && err.message) || '').replace(/[<>&]/g, '').slice(0, 200);
        say(`${t('pr.fail')} <a href="mailto:${PROPOSE_TO}">${PROPOSE_TO}</a>${why ? `<br><small>(${why})</small>` : ''}`);
      } finally {
        send.disabled = false;
        $('span', send).textContent = label;
      }
    });
    if (location.hash === '#protasi') open();
  }

  function initEmy() {
    const dlg = $('#emy');
    $('#emyOpen').addEventListener('click', openEmy);
    $('#vEmy').addEventListener('click', openEmy);
    $('#emyClose').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) { dlg.close(); return; }
      const b = e.target.closest('[data-cam]');
      if (b) { dlg.close(); openViewer(b.dataset.cam); }
    });
    $('#emyHide').addEventListener('click', () => {
      try { sessionStorage.setItem('nhe-emy-hide', emyKey()); } catch { /* noop */ }
      dlg.close();
      renderEmy();
    });
    loadEmy();
  }

  function loadEmy() {
    if (document.visibilityState === 'hidden') return;
    lastEmy = Date.now();
    if (emyDemo) { emyList = emySample(); renderEmy(); return; }
    getJson(EMY_URL).then((d) => {
      const now = Date.now();
      emyList = (d.w || []).filter((w) => Date.parse(w.expires) > now && EMY_AREA[w.area]);
      renderEmy();
    }).catch(() => {});
  }

  function intro() {
    const el = $('#intro');
    let seen = false;
    try { seen = sessionStorage.getItem('nhe-intro') === '1'; sessionStorage.setItem('nhe-intro', '1'); } catch { /* noop */ }
    const finish = () => {
      el.classList.add('done');
      $('.hero__title').classList.add('in');
      observeReveals();
    };
    if (reduced || seen || location.hash.startsWith('#cam/') || location.hash.startsWith('#perioxi/')) { el.remove(); finish(); return; }
    setTimeout(finish, 1100);
    setTimeout(() => el.remove(), 1600);
  }

  // ── Language ────────────────────────────────────────────
  // Below-the-fold parts are filled in once the first screen is up (idle time), so the page shows sooner.
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
  function applyLang(first) {
    document.documentElement.lang = lang;
    // the HTML already holds the right language (/ Greek, /en/ English): only touch what differs
    $$('[data-i18n]').forEach((el) => { const v = t(el.dataset.i18n); if (el.textContent !== v) el.textContent = v; });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    document.title = lang === 'el'
      ? 'Northellas.eyes | Κάμερες Ελλάδα live · Ζωντανές κάμερες καιρού'
      : 'Northellas.eyes | Greece live webcams · Weather cams in Northern Greece';
    renderGrid();
    renderRegions();
    updateChips();
    if (viewer.open && current) fillViewerText(current);
    if (camMap) mapLang();
    const later = () => { renderRecords(); renderMarquees(); renderGallery(); renderMoon(); };
    if (first) idle(later); else later();
    if (emyList.length) renderEmy();
    stampRefresh();
  }


  // ── Moon ────────────────────────────────────────────────
  // Lit side on the right while waxing (as seen from Greece); craters only show on the lit part.
  const CRATERS = [[72, 70, 15], [118, 58, 10], [128, 112, 18], [84, 128, 12], [104, 92, 7], [62, 104, 8], [140, 82, 6], [102, 146, 9]];
  function moonSvg(elong, small, illum = 1) {
    const MN = window.NHE_MOON;
    const lit = MN.litPath(elong, 100, 100, 90);
    if (small) return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" class="moon-dark"/><path d="${lit}" class="moon-lit-s"/><circle cx="100" cy="100" r="90" class="moon-rim"/></svg>`;
    return `<defs><radialGradient id="mLit" cx="38%" cy="34%" r="75%"><stop offset="0" stop-color="#fffaf0"/><stop offset=".65" stop-color="#ece5d3"/><stop offset="1" stop-color="#bdb6a6"/></radialGradient>`
      + `<radialGradient id="mGlow"><stop offset=".55" stop-color="rgba(255,236,190,.28)"/><stop offset="1" stop-color="rgba(255,236,190,0)"/></radialGradient>`
      + `<clipPath id="mClip"><path d="${lit}"/></clipPath></defs>`
      + `<circle cx="100" cy="100" r="100" fill="url(#mGlow)" opacity="${(0.25 + 0.75 * illum).toFixed(2)}"/>`
      + `<circle cx="100" cy="100" r="90" class="moon-dark"/>`
      + `<path d="${lit}" fill="url(#mLit)"/>`
      + `<g clip-path="url(#mClip)" class="moon-craters">${CRATERS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
      + `<circle cx="100" cy="100" r="90" class="moon-rim"/>`;
  }
  // Small moon phase + % lit in the corner of every camera card (same moon for all of them).
  function cardMoon() {
    const MN = window.NHE_MOON;
    if (!MN) return '';
    const m = MN.moonNow();
    return `<span class="card__moon" title="${t('moon.' + m.phase)}">${moonSvg(m.elong, true)}${Math.round(m.illum * 100)}%</span>`;
  }
  function renderMoon() {
    const MN = window.NHE_MOON;
    if (!MN || !$('#moon')) return;
    const m = MN.moonNow();
    const svg = $('#moonSvg');
    svg.innerHTML = moonSvg(m.elong, false, m.illum);
    svg.setAttribute('aria-label', t('moon.' + m.phase));
    $('#moonName').textContent = t('moon.' + m.phase);
    $('#moonIllum').textContent = Math.round(m.illum * 100) + '%';
    $('#moonAge').textContent = m.age == null ? '–' : m.age.toLocaleString(locale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' ' + t('moon.days');
    const day = new Intl.DateTimeFormat(locale(), { timeZone: 'Europe/Athens', weekday: 'short', day: 'numeric', month: 'short' });
    const hm = new Intl.DateTimeFormat(locale(), { timeZone: 'Europe/Athens', hour: '2-digit', minute: '2-digit', hour12: false });
    $$('#grid .card__moon').forEach((el) => { el.outerHTML = cardMoon(); });
    $('#moonNext').innerHTML = m.next.map((e) => `<li>${moonSvg(e.type * 90, true)}<span><b>${t('moon.' + e.type * 2)}</b><small>${day.format(e.date)} · ${hm.format(e.date)}</small></span></li>`).join('');
  }

  // ── Gallery ─────────────────────────────────────────────
  const GALLERY = window.NHE_GALLERY || {};
  const galYears = Object.keys(GALLERY).sort((a, b) => b - a);
  let galYear = galYears[0];
  let lbIndex = 0;
  const galPhotos = () => GALLERY[galYear] || [];
  const galSrc = (p, sm) => `/img/gallery/${galYear}/${p.img}${sm ? '-sm' : ''}.webp`;
  const galDate = (p) => {
    const d = new Date(p.at);
    return d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
      + ' · ' + d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  function renderGallery() {
    const years = $('#galYears');
    if (!years || !galYears.length) return;
    years.querySelectorAll('.chip').forEach((c) => c.remove());
    galYears.forEach((y) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (y === galYear ? ' is-on' : '');
      b.dataset.year = y;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', y === galYear);
      b.innerHTML = `<span>${y}</span> <small>${GALLERY[y].length}</small>`;
      years.appendChild(b);
    });
    $('#galGrid').innerHTML = galPhotos().map((p, i) => `
      <button type="button" class="gal__item" data-i="${i}" style="--i:${i}">
        <img src="${galSrc(p, true)}" alt="${L(p.place)}: ${L(p.text)}" loading="lazy" decoding="async">
        <span class="gal__tag gal__tag--${p.tag}">${t('gal.tag.' + p.tag)}</span>
        <span class="gal__cap"><b>${L(p.place)}</b><small>${galDate(p)}</small></span>
        <span class="gal__zoom" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></span>
      </button>`).join('');
    requestAnimationFrame(moveGalPill);
    const lb = $('#lb');
    if (lb && lb.open) fillLightbox();
  }

  function moveGalPill() {
    const on = $('#galYears .chip.is-on');
    const pill = $('#galPill');
    if (!on || !pill) return;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.transform = `translateX(${on.offsetLeft}px)`;
  }

  function fillLightbox(dir = 0) {
    const p = galPhotos()[lbIndex];
    if (!p) return;
    const img = $('#lbImg');
    img.classList.remove('is-in', 'from-l', 'from-r');
    if (dir) img.classList.add(dir > 0 ? 'from-r' : 'from-l');
    img.onload = () => requestAnimationFrame(() => img.classList.add('is-in'));
    img.src = galSrc(p, false);
    img.alt = `${L(p.place)}: ${L(p.text)}`;
    if (img.complete) requestAnimationFrame(() => img.classList.add('is-in'));
    $('#lbTag').textContent = t('gal.tag.' + p.tag);
    $('#lbTag').className = 'gal__tag gal__tag--' + p.tag;
    $('#lbPlace').textContent = L(p.place);
    $('#lbText').textContent = L(p.text);
    $('#lbDate').textContent = galDate(p);
    $('#lbCount').textContent = `${lbIndex + 1} / ${galPhotos().length}`;
    $('#lbLiveText').textContent = t('gal.live');
    $('#lbCam').hidden = !p.cam || !CAMS.some((c) => c.id === p.cam);
    $('#lbClose').setAttribute('aria-label', t('gal.close'));
    const next = galPhotos()[(lbIndex + 1) % galPhotos().length];
    if (next) new Image().src = galSrc(next, false);
  }

  function stepLightbox(d) {
    const n = galPhotos().length;
    if (n < 2) return;
    lbIndex = (lbIndex + d + n) % n;
    fillLightbox(d);
  }

  function openLightbox(i) {
    const lb = $('#lb');
    lbIndex = i;
    fillLightbox();
    if (!lb.open) lb.showModal();
    document.documentElement.classList.add('lb-open');
  }

  function initGallery() {
    const lb = $('#lb');
    if (!lb || !galYears.length) return;
    $('#galYears').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip || chip.dataset.year === galYear) return;
      galYear = chip.dataset.year;
      renderGallery();
    });
    $('#galGrid').addEventListener('click', (e) => {
      const item = e.target.closest('.gal__item');
      if (item) openLightbox(+item.dataset.i);
    });
    addEventListener('resize', moveGalPill);
    lb.addEventListener('close', () => document.documentElement.classList.remove('lb-open'));
    $('#lbClose').addEventListener('click', () => lb.close());
    $('#lbPrev').addEventListener('click', () => stepLightbox(-1));
    $('#lbNext').addEventListener('click', () => stepLightbox(1));
    lb.addEventListener('click', (e) => { if (e.target === lb || e.target.id === 'lbStage') lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
    });
    $('#lbCam').addEventListener('click', () => {
      const p = galPhotos()[lbIndex];
      lb.close();
      if (p && p.cam) openViewer(p.cam);
    });
    let x0 = null, y0 = 0;
    lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) stepLightbox(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) lb.close();
    }, { passive: true });
  }

  // ── Wire up ─────────────────────────────────────────────
  function init() {
    $('#year').textContent = new Date().getFullYear();
    $('#heroCount').textContent = CAMS.length;
    $('#statCams').dataset.count = CAMS.length;

    applyLang(true);
    intro();
    lazyNewsPhoto();
    // the star sky starts after the page has loaded, so it doesn't compete with the first paint
    if (document.readyState === 'complete') idle(starfield);
    else addEventListener('load', () => idle(starfield), { once: true });
    if (!reduced) parallax();
    onScroll();
    magnetic();
    clock();

    $('#langBtn').addEventListener('click', (e) => {
      e.preventDefault();
      // the other language lives at its own address; keep the open camera (#cam/<id>)
      const next = lang === 'el' ? 'en' : 'el';
      store.set('nhe-lang', next);
      location.href = (next === 'en' ? '/en/' : '/') + location.hash;
    });

    const burger = $('#burger');
    const nav = $('#nav');
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', open);
      nav.classList.toggle('is-open', open);
    });
    $$('a', nav).forEach((a) => a.addEventListener('click', () => {
      burger.setAttribute('aria-expanded', 'false');
      nav.classList.remove('is-open');
    }));

    $('#chips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (chip) setFilter(chip.dataset.region);
    });
    addEventListener('resize', movePill);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
    $('#search').addEventListener('input', (e) => { query = e.target.value; renderGrid(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !viewer.open && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#search').focus(); }
    });

    $('#heroOpen').addEventListener('click', () => openShare());

    $('#vClose').addEventListener('click', () => closeViewer());
    viewer.addEventListener('cancel', (e) => { e.preventDefault(); closeViewer(); });
    viewer.addEventListener('close', () => document.documentElement.classList.remove('viewer-open'));
    viewer.addEventListener('click', (e) => { if (e.target === viewer) closeViewer(); });
    $('#vPrev').addEventListener('click', () => step(-1));
    $('#vNext').addEventListener('click', () => step(1));
    document.addEventListener('keydown', (e) => {
      if (!viewer.open) return;
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    let touchX = null;
    let touchY = null;
    const media = $('#vMedia');
    new MutationObserver(placeLogo).observe(media, { childList: true });
    media.addEventListener('load', placeLogo, true);
    if ('ResizeObserver' in window) new ResizeObserver(placeLogo).observe($('#vStage'));
    else addEventListener('resize', placeLogo);
    $('#vStage').addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
    $('#vStage').addEventListener('touchend', (e) => {
      const x0 = touchX;
      touchX = null;
      if (x0 == null || tab === 'timelapse') return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - touchY;
      // only a clearly sideways swipe changes camera; scrolling down the text must not
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    });
    $('#vFull').addEventListener('click', () => {
      const el = $('#vStage');
      const video = $('#vMedia video');
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (video && video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    });
    $('#vFav').addEventListener('click', () => { if (current) toggleFav(current); });
    $('#vShare').addEventListener('click', () => { if (current) openShare(current); });
    initShare();
    initShot();

    const io = 'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => entries.forEach((en) => {
        if (en.isIntersecting) { loadEmbed(en.target); io.unobserve(en.target); }
      }), { rootMargin: '300px' })
      : null;
    $$('.embed').forEach((box) => {
      $('.embed__load', box).addEventListener('click', () => loadEmbed(box));
      if (io) io.observe(box);
    });

    initMap();
    initGallery();

    window.addEventListener('popstate', routeFromHash);
    routeFromHash();

    setInterval(refreshImages, REFRESH_MS);
    setInterval(() => { renderMoon(); if (current) paintViewerSun(); }, 60 * 1000);
    // The online check asks all 30 streams; start it after the page and its photos have loaded,
    // so it never competes with what the visitor sees first.
    const startChecks = () => {
      const go = () => { checkStatus(); setInterval(checkStatus, STATUS_MS); };
      if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2500);
    };
    if (document.readyState === 'complete') startChecks(); else window.addEventListener('load', startChecks, { once: true });
    loadWeather();
    setInterval(loadWeather, WX_MS);
    initEmy();
    initPropose();
    setInterval(loadEmy, EMY_MS);
    stampRefresh(new Date());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { refreshImages(); renderMoon(); if (current) paintViewerSun(); if (Date.now() - lastCheck > 60000) checkStatus(); if (Date.now() - lastWx > WX_MS) loadWeather(); if (Date.now() - lastEmy > EMY_MS) loadEmy(); }
    });
  }

  function routeFromHash() {
    const m = location.hash.match(/^#cam\/([\w-]+)/);
    const r = location.hash.match(/^#perioxi\/(west|central|east)$/);
    if (r && filter !== r[1]) {
      setFilter(r[1]);
      requestAnimationFrame(() => $('#cams').scrollIntoView({ behavior: 'auto' }));
    }
    if (m) openViewer(m[1], { push: false });
    else if (viewer.open) closeViewer({ pop: true });
  }

  init();
})();
