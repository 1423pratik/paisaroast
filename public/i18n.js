/* PaisaRoast interface translations. Other languages use the English interface. */
(function () {
  'use strict';
const ROWS = [["Skip to main content", "मुख्य मजकुराकडे जा", "मुख्य सामग्री पर जाएँ"], ["Track. Get roasted. Save more.", "खर्च नोंदवा. खर्चावर टीका ऐका. अधिक बचत करा.", "खर्च दर्ज करें। खर्च पर चुटकी लें। ज़्यादा बचत करें।"], ["Roast language", "भाषा", "भाषा"], ["Settings", "सेटिंग्ज", "सेटिंग्स"], ["Close settings", "सेटिंग्ज बंद करा", "सेटिंग्स बंद करें"], ["Close share card", "शेअर कार्ड बंद करा", "शेयर कार्ड बंद करें"], ["DPDP · On-device data · No bank login · No SMS", "DPDP · डेटा तुमच्या डिव्हाइसवर · बँक लॉगिन नाही · SMS नाही", "DPDP · डेटा आपके डिवाइस पर · बैंक लॉगिन नहीं · SMS नहीं"], ["Install: tap", "इन्स्टॉल करण्यासाठी टॅप करा", "इंस्टॉल करने के लिए टैप करें"], ["Share", "शेअर करा", "शेयर करें"], ["Add to Home Screen", "होम स्क्रीनवर जोडा", "होम स्क्रीन पर जोड़ें"], ["Dismiss install tip", "इन्स्टॉल सूचना बंद करा", "इंस्टॉल सूचना बंद करें"], ["Add PaisaRoast to your home screen. It opens like an app, in one tap.", "PaisaRoast तुमच्या होम स्क्रीनवर जोडा. ते एका टॅपमध्ये ॲपसारखे उघडेल.", "PaisaRoast को अपनी होम स्क्रीन पर जोड़ें। यह एक टैप में ऐप की तरह खुलेगा।"], ["Install App", "ॲप इन्स्टॉल करा", "ऐप इंस्टॉल करें"], ["Welcome! Your data stays private in this browser. Set your monthly budget to start, or look around with sample data.", "स्वागत आहे! तुमचा डेटा या ब्राउझरमध्ये खाजगी राहतो. सुरू करण्यासाठी मासिक बजेट ठरवा किंवा नमुना डेटासह ॲप पहा.", "स्वागत है! आपका डेटा इस ब्राउज़र में निजी रहता है। शुरू करने के लिए मासिक बजट तय करें या नमूना डेटा के साथ ऐप देखें।"], ["Set my budget", "माझे बजेट ठरवा", "मेरा बजट तय करें"], ["Load sample data", "नमुना डेटा लोड करा", "नमूना डेटा लोड करें"], ["Viewing", "तुम्ही पाहत आहात", "आप देख रहे हैं"], ["sample data", "नमुना डेटा", "नमूना डेटा"], ["for demo", "डेमोसाठी", "डेमो के लिए"], ["Reset / Clear demo data", "डेमो डेटा रीसेट करा / हटवा", "डेमो डेटा रीसेट करें / हटाएँ"], ["Safe to spend today", "आज खर्च करू शकता", "आज खर्च कर सकते हैं"], ["of month used", "महिन्याचे बजेट वापरले", "महीने का बजट खर्च हुआ"], ["Spent today", "आजचा खर्च", "आज का खर्च"], ["Spent this month", "या महिन्याचा खर्च", "इस महीने का खर्च"], ["Left this month", "या महिन्यात शिल्लक", "इस महीने शेष"], ["Money saved", "वाचवलेले पैसे", "बचाया गया पैसा"], ["Monthly budget", "मासिक बजेट", "मासिक बजट"], ["Edit", "बदला", "बदलें"], ["Edit budget", "बजेट बदला", "बजट बदलें"], ["Money habits", "पैशांच्या सवयी", "पैसे की आदतें"], ["Budget & goals", "बजेट आणि ध्येये", "बजट और लक्ष्य"], ["Cooling-off", "खरेदीपूर्वी थांबा", "खरीद से पहले रुकें"], ["Recurring", "नियमित खर्च", "नियमित खर्च"], ["Nudges", "सूचना", "सुझाव"], ["Privacy", "गोपनीयता", "गोपनीयता"], ["Edit budget & goal", "बजेट आणि ध्येय बदला", "बजट और लक्ष्य बदलें"], ["Monthly budget (₹)", "मासिक बजेट (₹)", "मासिक बजट (₹)"], ["Savings goal name", "बचत ध्येयाचे नाव", "बचत लक्ष्य का नाम"], ["e.g. Emergency Fund", "उदा. आपत्कालीन निधी", "जैसे आपातकालीन निधि"], ["Savings target (₹)", "बचतीचे लक्ष्य (₹)", "बचत का लक्ष्य (₹)"], ["e.g. 25000", "उदा. 25000", "जैसे 25000"], ["Cancel", "रद्द करा", "रद्द करें"], ["Save budget & goal", "बजेट आणि ध्येय जतन करा", "बजट और लक्ष्य सहेजें"], ["Daily Safe-to-Spend", "दररोज सुरक्षित खर्च", "दैनिक सुरक्षित खर्च"], ["Total money saved", "एकूण बचत", "कुल बचत"], ["Monthly budget used", "वापरलेले मासिक बजेट", "उपयोग किया गया मासिक बजट"], ["Savings goal progress", "बचत ध्येयाची प्रगती", "बचत लक्ष्य की प्रगति"], ["Goal progress counts purchases you avoided. Transfer the money yourself to turn it into actual savings.", "टाळलेल्या खरेदीतून ध्येयाची प्रगती मोजली जाते. प्रत्यक्ष बचत करण्यासाठी हे पैसे स्वतः बचत खात्यात वर्ग करा.", "लक्ष्य की प्रगति उन खरीदारियों से गिनी जाती है जिन्हें आपने टाला। वास्तविक बचत के लिए यह पैसा खुद बचत खाते में डालें।"], ["Spending by category this month", "या महिन्यातील प्रकारानुसार खर्च", "इस महीने श्रेणी के अनुसार खर्च"], ["Log an expense", "खर्च नोंदवा", "खर्च दर्ज करें"], ["Expense entry method", "खर्च नोंदवण्याची पद्धत", "खर्च दर्ज करने का तरीका"], ["Voice", "आवाज", "आवाज़"], ["Type", "टाइप करा", "टाइप करें"], ["UPI SMS", "UPI SMS", "UPI SMS"], ["Quick log · tap to add instantly", "झटपट नोंद · लगेच जोडण्यासाठी टॅप करा", "तुरंत दर्ज करें · जोड़ने के लिए टैप करें"], ["Chai ₹20", "चहा ₹20", "चाय ₹20"], ["Auto ₹50", "रिक्षा ₹50", "ऑटो ₹50"], ["Coffee ₹180", "कॉफी ₹180", "कॉफ़ी ₹180"], ["Swiggy ₹320", "स्विगी ₹320", "स्विगी ₹320"], ["Tap to speak", "बोलण्यासाठी टॅप करा", "बोलने के लिए टैप करें"], ["Stop recording", "रेकॉर्डिंग थांबवा", "रिकॉर्डिंग रोकें"], ["Tap and say it: \"Swiggy pe 420 ka biryani, 50% off coupon se\"", "टॅप करा आणि बोला: \"स्विगीवर 420 रुपयांची बिर्याणी, 50% सूट कूपनने\"", "टैप करें और बोलें: \"स्विगी पर 420 रुपये की बिरयानी, 50% छूट वाले कूपन से\""], ["English, Hinglish and 10 Indian languages via Sarvam speech-to-text", "Sarvam द्वारे इंग्रजी, हिंग्लिश आणि 10 भारतीय भाषांतील बोलणे मजकुरात बदला", "Sarvam के ज़रिए अंग्रेज़ी, हिंग्लिश और 10 भारतीय भाषाओं की आवाज़ को टेक्स्ट में बदलें"], ["Transcript appears here (you can edit)", "तुम्ही बोललेला मजकूर येथे दिसेल (तुम्ही बदलू शकता)", "आपकी बोली गई बात यहाँ दिखेगी (आप बदल सकते हैं)"], ["Voice expense transcript", "आवाजाद्वारे सांगितलेल्या खर्चाचा मजकूर", "आवाज़ से बताए गए खर्च का विवरण"], ["Log", "नोंदवा", "दर्ज करें"], ["Log voice expense", "आवाजाद्वारे सांगितलेला खर्च नोंदवा", "आवाज़ से बताए गए खर्च को दर्ज करें"], ["e.g. \"Swiggy 420 biryani 50% off coupon\"", "उदा. \"स्विगी 420 बिर्याणी 50% सूट कूपन\"", "जैसे \"स्विगी 420 बिरयानी 50% छूट कूपन\""], ["Expense description and amount", "खर्चाचे वर्णन आणि रक्कम", "खर्च का विवरण और राशि"], ["Swiggy 420", "स्विगी 420", "स्विगी 420"], ["Groceries 650", "किराणा 650", "किराना 650"], ["Sale sneakers", "सूटमधील स्नीकर्स", "सेल वाले स्नीकर्स"], ["Chai 20", "चहा 20", "चाय 20"], ["Log & roast me", "नोंदवा आणि मला टीका ऐकवा", "दर्ज करें और मुझ पर चुटकी लें"], ["Paste a bank / UPI debit SMS, e.g. Rs. 450.00 debited from A/c XX1234 to VPA zomato@okaxis on 23-12-26", "बँक / UPI मधून पैसे कापल्याचा SMS येथे पेस्ट करा, उदा. Rs. 450.00 debited from A/c XX1234 to VPA zomato@okaxis on 23-12-26", "बैंक / UPI से पैसे कटने का SMS यहाँ पेस्ट करें, जैसे Rs. 450.00 debited from A/c XX1234 to VPA zomato@okaxis on 23-12-26"], ["Bank or UPI debit SMS", "बँक किंवा UPI डेबिट SMS", "बैंक या UPI डेबिट SMS"], ["Zomato SMS", "झोमॅटो SMS", "ज़ोमैटो SMS"], ["Myntra card SMS", "मिंत्रा कार्ड SMS", "मिंत्रा कार्ड SMS"], ["Parse & log", "SMS वाचा आणि खर्च नोंदवा", "SMS पढ़ें और खर्च दर्ज करें"], ["Monthly Recurring", "दर महिन्याला होणारा खर्च", "हर महीने होने वाला खर्च"], ["Subscription, bill or autopay that repeats every month", "दर महिन्याला पुन्हा होणारे सबस्क्रिप्शन, बिल किंवा ऑटोपे", "हर महीने दोहराया जाने वाला सब्सक्रिप्शन, बिल या ऑटोपे"], ["WANT", "इच्छा", "चाहत"], ["NEED", "गरज", "ज़रूरत"], ["OFFER TRAP", "ऑफरचा सापळा", "ऑफ़र का जाल"], ["Wrong tag?", "चुकीचे वर्गीकरण?", "गलत श्रेणी?"], ["Need", "गरज", "ज़रूरत"], ["Want", "इच्छा", "चाहत"], ["Offer trap", "ऑफरचा सापळा", "ऑफ़र का जाल"], ["Hear roast", "टीका ऐका", "रोस्ट सुनें"], ["Share card", "कार्ड शेअर करा", "कार्ड शेयर करें"], ["Should I buy this?", "मी हे विकत घ्यावे का?", "क्या मुझे यह खरीदना चाहिए?"], ["Check before you pay", "पैसे देण्यापूर्वी तपासा", "पैसे देने से पहले जाँचें"], ["Item, e.g. Boat headphones", "वस्तू, उदा. Boat हेडफोन", "वस्तु, जैसे Boat हेडफ़ोन"], ["Item you want to buy", "तुम्हाला विकत घ्यायची असलेली वस्तू", "वह वस्तु जो आप खरीदना चाहते हैं"], ["Price ₹", "किंमत ₹", "कीमत ₹"], ["Price in rupees", "रुपयांमध्ये किंमत", "रुपये में कीमत"], ["Reason, e.g. 50% off sale", "कारण, उदा. 50% सुटीची सेल", "कारण, जैसे 50% छूट वाली सेल"], ["Reason for buying", "खरेदीचे कारण", "खरीदने का कारण"], ["Ask PaisaRoast", "PaisaRoast ला विचारा", "PaisaRoast से पूछें"], ["SKIP", "खरेदी टाळा", "खरीद टालें"], ["BUY", "खरेदी करा", "खरीदें"], ["Hear it", "ऐका", "सुनें"], ["Skipped it — Add to Saved", "खरेदी टाळली — बचतीत जोडा", "खरीद टाली — बचत में जोड़ें"], ["Cool Off for 24h", "24 तास थांबा", "24 घंटे रुकें"], ["I bought it anyway", "तरीही मी हे विकत घेतले", "फिर भी मैंने यह खरीद लिया"], ["24-Hour Cooling-Off Vault", "24 तासांचा विचार-विराम", "24 घंटे का सोचने का समय"], ["Pause before buying. Come back after 24 hours and decide with a clear head.", "खरेदी करण्यापूर्वी थांबा. 24 तासांनंतर शांतपणे निर्णय घ्या.", "खरीदने से पहले रुकें। 24 घंटे बाद शांत मन से निर्णय लें।"], ["Recurring Leaks", "नियमित खर्चांमधील गळती", "नियमित खर्चों में रिसाव"], ["Fixed Monthly Burn", "दर महिन्याचा निश्चित खर्च", "हर महीने का तय खर्च"], ["Annualized Cost", "वार्षिक खर्च", "वार्षिक खर्च"], ["Mark an expense as Monthly Recurring to track it here. Stopping tracking does not cancel the actual subscription or delete the expense.", "एखादा खर्च येथे पाहण्यासाठी तो दर महिन्याला होणारा खर्च म्हणून निवडा. येथे ट्रॅक करणे थांबवल्याने प्रत्यक्ष सबस्क्रिप्शन रद्द होत नाही किंवा खर्च हटवला जात नाही.", "किसी खर्च को यहाँ देखने के लिए उसे हर महीने होने वाला खर्च चुनें। यहाँ ट्रैक करना बंद करने से वास्तविक सब्सक्रिप्शन रद्द नहीं होता और खर्च नहीं हटता।"], ["Habit nudges", "चांगल्या सवयींसाठी सूचना", "अच्छी आदतों के लिए सुझाव"], ["Private · on this device", "खाजगी · या डिव्हाइसवर", "निजी · इस डिवाइस पर"], ["General habit guidance based on your local logs — verify before making financial decisions.", "तुमच्या डिव्हाइसवरील नोंदींवर आधारित सर्वसाधारण मार्गदर्शन — आर्थिक निर्णय घेण्यापूर्वी पडताळणी करा.", "आपके डिवाइस पर दर्ज खर्चों पर आधारित सामान्य मार्गदर्शन — वित्तीय निर्णय लेने से पहले जाँच लें।"], ["Need vs Want vs Offer Trap", "गरज विरुद्ध इच्छा विरुद्ध ऑफरचा सापळा", "ज़रूरत बनाम चाहत बनाम ऑफ़र का जाल"], ["Last 7 days", "मागील 7 दिवस", "पिछले 7 दिन"], ["By category", "प्रकारानुसार", "श्रेणी के अनुसार"], ["Recent expenses", "अलीकडील खर्च", "हाल के खर्च"], ["Show all expenses", "सर्व खर्च दाखवा", "सभी खर्च दिखाएँ"], ["Show recent 60", "अलीकडील 60 खर्च दाखवा", "हाल के 60 खर्च दिखाएँ"], ["Smart skips", "शहाणपणाने टाळलेल्या खरेदी", "समझदारी से टाली गई खरीदारियाँ"], ["Privacy & Data", "गोपनीयता आणि डेटा", "गोपनीयता और डेटा"], ["Download your expenses as a spreadsheet or save a full backup of your budget, savings, cooling-off items and settings. Exports contain your personal financial records, so keep them safe.", "तुमचे खर्च स्प्रेडशीट म्हणून डाउनलोड करा किंवा बजेट, बचत, थांबवलेल्या खरेदी आणि सेटिंग्जचा पूर्ण बॅकअप जतन करा. डाउनलोड केलेल्या फाइल्समध्ये तुमची वैयक्तिक आर्थिक माहिती असते, म्हणून त्या सुरक्षित ठेवा.", "अपने खर्च स्प्रेडशीट के रूप में डाउनलोड करें या बजट, बचत, रोकी गई खरीदारियों और सेटिंग्स का पूरा बैकअप सहेजें। डाउनलोड की गई फ़ाइलों में आपकी निजी वित्तीय जानकारी होती है, इसलिए उन्हें सुरक्षित रखें।"], ["Export CSV", "CSV डाउनलोड करा", "CSV डाउनलोड करें"], ["Export JSON", "JSON बॅकअप डाउनलोड करा", "JSON बैकअप डाउनलोड करें"], ["Restore JSON backup", "JSON बॅकअप पुनर्संचयित करा", "JSON बैकअप पुनर्स्थापित करें"], ["Wipe All Local Data", "डिव्हाइसवरील सर्व डेटा हटवा", "डिवाइस का सारा डेटा हटाएँ"], ["Powered by", "तंत्रज्ञान", "तकनीक"], [": Saaras speech-to-text · Sarvam LLM · Bulbul voice · Mayura translate", ": Saaras आवाजातून मजकूर · Sarvam LLM · Bulbul आवाज · Mayura भाषांतर", ": Saaras आवाज़ से टेक्स्ट · Sarvam LLM · Bulbul आवाज़ · Mayura अनुवाद"], ["#PaisaRoast · Sarvam Year-End Hackathon · Resolution 03: Save More Money", "#PaisaRoast · Sarvam वर्षअखेर हॅकाथॉन · संकल्प 03: अधिक पैसे वाचवा", "#PaisaRoast · Sarvam वर्षांत हैकाथॉन · संकल्प 03: ज़्यादा पैसे बचाएँ"], ["Roast persona", "टीका करणारे पात्र", "रोस्ट करने वाला किरदार"], ["Strict Indian Parent", "कडक भारतीय पालक", "सख्त भारतीय माता-पिता"], ["Sarcastic Best Friend", "उपहास करणारा जिवलग मित्र", "ताना मारने वाला पक्का दोस्त"], ["Calm Financial Coach", "शांत आर्थिक मार्गदर्शक", "शांत वित्तीय सलाहकार"], ["\"Beta, paise ped pe ugte hain kya?\"", "\"बाळा, पैसे झाडाला लागतात का?\"", "\"बेटा, पैसे पेड़ पर उगते हैं क्या?\""], ["\"Bold of you to assume payday will save you.\"", "\"पगार तुला वाचवेल असे वाटते? मोठा आत्मविश्वास आहे!\"", "\"लगता है तनख्वाह तुम्हें बचा लेगी? हिम्मत तो अच्छी है!\""], ["\"Wants are fine, just make them deliberate.\"", "\"इच्छा पूर्ण करणे ठीक आहे, फक्त विचार करून खर्च करा.\"", "\"इच्छाएँ पूरी करना ठीक है, बस सोच-समझकर खर्च करें।\""], ["Save", "जतन करा", "सहेजें"], ["Delete all my data", "माझा सर्व डेटा हटवा", "मेरा सारा डेटा हटाएँ"], ["Edit expense", "खर्च बदला", "खर्च बदलें"], ["Close edit expense", "खर्च बदलण्याची विंडो बंद करा", "खर्च बदलने की विंडो बंद करें"], ["Item", "वस्तू", "वस्तु"], ["Amount (₹)", "रक्कम (₹)", "राशि (₹)"], ["Category", "प्रकार", "श्रेणी"], ["Save changes", "बदल जतन करा", "बदलाव सहेजें"], ["Spend Roast Card", "खर्चाचे रोस्ट कार्ड", "खर्च का रोस्ट कार्ड"], ["Download PNG", "PNG डाउनलोड करा", "PNG डाउनलोड करें"], ["Accessibility", "सुलभता", "सुलभता"], ["Simple / Large-Text Mode", "सोपा / मोठ्या अक्षरांचा मोड", "सरल / बड़े अक्षरों वाला मोड"], ["Larger text, bigger buttons, fewer distractions and higher contrast. Changes apply immediately.", "मोठी अक्षरे, मोठी बटणे, कमी गुंतागुंत आणि अधिक स्पष्ट रंग. बदल लगेच लागू होतात.", "बड़े अक्षर, बड़े बटन, कम अव्यवस्था और अधिक स्पष्ट रंग। बदलाव तुरंत लागू होते हैं।"], ["Privacy & DPDP notice", "गोपनीयता आणि DPDP सूचना", "गोपनीयता और DPDP सूचना"], ["Your expenses, savings and settings are stored only in this browser. PaisaRoast does not ask for bank login or SMS permissions.", "तुमचे खर्च, बचत आणि सेटिंग्ज फक्त या ब्राउझरमध्ये साठवले जातात. PaisaRoast बँक लॉगिन किंवा SMS परवानगी मागत नाही.", "आपके खर्च, बचत और सेटिंग्स केवल इस ब्राउज़र में सहेजे जाते हैं। PaisaRoast बैंक लॉगिन या SMS की अनुमति नहीं माँगता।"], ["When you use online features, your expense text, voice recording or budget details are sent to the PaisaRoast server and Sarvam AI to create roasts, transcribe speech, translate or read replies aloud. The server does not save these records to a database.", "ऑनलाइन सुविधा वापरताना रोस्ट तयार करण्यासाठी, बोलणे मजकुरात बदलण्यासाठी, भाषांतर करण्यासाठी किंवा उत्तरे मोठ्याने वाचण्यासाठी तुमच्या खर्चाचा मजकूर, आवाजाचे रेकॉर्डिंग किंवा बजेटची माहिती PaisaRoast सर्व्हर आणि Sarvam AI कडे पाठवली जाते. सर्व्हर या नोंदी डेटाबेसमध्ये जतन करत नाही.", "ऑनलाइन सुविधाओं का उपयोग करने पर रोस्ट बनाने, आवाज़ को टेक्स्ट में बदलने, अनुवाद करने या जवाब सुनाने के लिए आपके खर्च का टेक्स्ट, आवाज़ की रिकॉर्डिंग या बजट की जानकारी PaisaRoast सर्वर और Sarvam AI को भेजी जाती है। सर्वर इन रिकॉर्ड को डेटाबेस में सहेजता नहीं है।"], ["You can export, correct or delete your data at any time. Turn on local-only mode to withdraw from online processing.", "तुम्ही कधीही तुमचा डेटा डाउनलोड, दुरुस्त किंवा हटवू शकता. ऑनलाइन प्रक्रिया थांबवण्यासाठी फक्त-डिव्हाइस मोड सुरू करा.", "आप कभी भी अपना डेटा डाउनलोड, सुधार या हटा सकते हैं। ऑनलाइन प्रोसेसिंग बंद करने के लिए केवल-डिवाइस मोड चालू करें।"], ["Local-only mode", "फक्त-डिव्हाइस मोड", "केवल-डिवाइस मोड"], ["Process expenses and purchase checks entirely in this browser, without sending them to the server or Sarvam AI. Cloud voice input is disabled; type your expense instead.", "खर्च आणि खरेदीची तपासणी पूर्णपणे या ब्राउझरमध्ये करा; माहिती सर्व्हर किंवा Sarvam AI कडे पाठवली जाणार नाही. क्लाउड आवाज इनपुट बंद राहील; त्याऐवजी खर्च टाइप करा.", "खर्च और खरीद की जाँच पूरी तरह इसी ब्राउज़र में करें; जानकारी सर्वर या Sarvam AI को नहीं भेजी जाएगी। क्लाउड आवाज़ इनपुट बंद रहेगा; इसकी जगह खर्च टाइप करें।"], ["Local-only mode is on. Type your expense below; your entry stays in this browser.", "फक्त-डिव्हाइस मोड सुरू आहे. खाली तुमचा खर्च टाइप करा; तुमची नोंद याच ब्राउझरमध्ये राहील.", "केवल-डिवाइस मोड चालू है। नीचे अपना खर्च टाइप करें; आपकी प्रविष्टि इसी ब्राउज़र में रहेगी।"], ["Local-only mode is on", "फक्त-डिव्हाइस मोड सुरू आहे", "केवल-डिवाइस मोड चालू है"], ["Local-only mode is off", "फक्त-डिव्हाइस मोड बंद आहे", "केवल-डिवाइस मोड बंद है"], ["Simple / Large-Text Mode is on", "सोपा / मोठ्या अक्षरांचा मोड सुरू आहे", "सरल / बड़े अक्षरों वाला मोड चालू है"], ["Simple / Large-Text Mode is off", "सोपा / मोठ्या अक्षरांचा मोड बंद आहे", "सरल / बड़े अक्षरों वाला मोड बंद है"], ["Backup & restore", "बॅकअप आणि पुनर्संचयित करणे", "बैकअप और पुनर्स्थापना"], ["Restoring a backup replaces the data currently in this browser. The file is read only on your device.", "बॅकअप पुनर्संचयित केल्यास या ब्राउझरमधील सध्याचा डेटा बदलला जाईल. फाइल फक्त तुमच्या डिव्हाइसवर वाचली जाते.", "बैकअप पुनर्स्थापित करने पर इस ब्राउज़र का मौजूदा डेटा बदल जाएगा। फ़ाइल केवल आपके डिवाइस पर पढ़ी जाती है।"], ["Undo", "पूर्ववत करा", "पूर्ववत करें"], ["Undo last expense", "शेवटचा खर्च पूर्ववत करा", "पिछला खर्च पूर्ववत करें"], ["Expense removed", "खर्च हटवला", "खर्च हटा दिया गया"], ["Backup restored", "बॅकअप पुनर्संचयित केला", "बैकअप पुनर्स्थापित किया गया"], ["Could not restore this file. Choose a valid PaisaRoast JSON backup. Your current data has not changed.", "ही फाइल पुनर्संचयित करता आली नाही. वैध PaisaRoast JSON बॅकअप निवडा. तुमचा सध्याचा डेटा बदललेला नाही.", "यह फ़ाइल पुनर्स्थापित नहीं हो सकी। मान्य PaisaRoast JSON बैकअप चुनें। आपका मौजूदा डेटा नहीं बदला है।"], ["Could not save the backup in this browser. Your current data has not changed.", "या ब्राउझरमध्ये बॅकअप जतन करता आला नाही. तुमचा सध्याचा डेटा बदललेला नाही.", "इस ब्राउज़र में बैकअप सहेजा नहीं जा सका। आपका मौजूदा डेटा नहीं बदला है।"], ["No spending yet this month.", "या महिन्यात अजून खर्च नाही.", "इस महीने अभी कोई खर्च नहीं है।"], ["Nothing logged yet. Say it, type it, or paste a UPI SMS.", "अजून कोणताही खर्च नोंदवलेला नाही. बोला, टाइप करा किंवा UPI SMS पेस्ट करा.", "अभी कोई खर्च दर्ज नहीं है। बोलें, टाइप करें या UPI SMS पेस्ट करें।"], ["Nothing parked. Use “Cool Off for 24h” after checking a purchase.", "कोणतीही खरेदी थांबवलेली नाही. खरेदी तपासल्यानंतर “24 तास थांबा” वापरा.", "कोई खरीदारी नहीं रोकी गई है। खरीदारी जाँचने के बाद “24 घंटे रुकें” का उपयोग करें।"], ["No recurring expenses marked yet.", "अजून कोणताही नियमित खर्च निवडलेला नाही.", "अभी कोई नियमित खर्च नहीं चुना गया है।"], ["Delete", "हटवा", "हटाएँ"], ["Share roast card", "रोस्ट कार्ड शेअर करा", "रोस्ट कार्ड शेयर करें"], ["Remove", "काढून टाका", "हटाएँ"], ["Remove saved item", "जतन केलेली नोंद काढून टाका", "सहेजी गई प्रविष्टि हटाएँ"], ["Skipped impulse buy", "अचानक मनात आलेली खरेदी टाळली", "अचानक मन में आई खरीदारी टाली"], ["Food Delivery", "अन्न वितरण सेवा", "फूड डिलीवरी"], ["Dining Out", "बाहेरचे खाणे", "बाहर का खाना"], ["Groceries", "किराणा", "किराना"], ["Transport", "वाहतूक", "परिवहन"], ["Shopping", "खरेदी", "खरीदारी"], ["Entertainment", "मनोरंजन", "मनोरंजन"], ["Bills & Recharge", "बिले आणि रिचार्ज", "बिल और रिचार्ज"], ["Health", "आरोग्य", "स्वास्थ्य"], ["Travel", "प्रवास", "यात्रा"], ["Education", "शिक्षण", "शिक्षा"], ["Rent & EMI", "भाडे आणि हप्ते", "किराया और किस्तें"], ["Other", "इतर", "अन्य"], ["Analysed by Sarvam LLM", "Sarvam LLM ने विश्लेषण केले", "Sarvam LLM ने विश्लेषण किया"], ["Offline guidance", "ऑफलाइन मार्गदर्शन", "ऑफ़लाइन मार्गदर्शन"], ["Processed on this device", "या डिव्हाइसवर प्रक्रिया केली", "इस डिवाइस पर प्रोसेस किया गया"], ["Offline guidance (demo AI limit reached for now, try again later)", "ऑफलाइन मार्गदर्शन (डेमो AI मर्यादा संपली आहे, नंतर प्रयत्न करा)", "ऑफ़लाइन मार्गदर्शन (डेमो AI की सीमा पूरी हो गई है, बाद में कोशिश करें)"], ["Offline guidance (Sarvam API: no credits available on this key)", "ऑफलाइन मार्गदर्शन (Sarvam API: या कीवर क्रेडिट उपलब्ध नाहीत)", "ऑफ़लाइन मार्गदर्शन (Sarvam API: इस कुंजी पर क्रेडिट उपलब्ध नहीं हैं)"], ["Loading voice…", "आवाज लोड होत आहे…", "आवाज़ लोड हो रही है…"], ["Voice is not available on this device.", "या डिव्हाइसवर आवाज उपलब्ध नाही.", "इस डिवाइस पर आवाज़ उपलब्ध नहीं है।"], ["Sarvam voice unavailable right now, using device voice.", "Sarvam आवाज सध्या उपलब्ध नाही, डिव्हाइसचा आवाज वापरत आहोत.", "Sarvam आवाज़ अभी उपलब्ध नहीं है, डिवाइस की आवाज़ का उपयोग हो रहा है।"], ["Translation unavailable, showing English.", "भाषांतर उपलब्ध नाही, इंग्रजी दाखवत आहोत.", "अनुवाद उपलब्ध नहीं है, अंग्रेज़ी दिखाई जा रही है।"], ["Tell me what you spent first.", "आधी तुम्ही काय खर्च केले ते सांगा.", "पहले बताएँ कि आपने क्या खर्च किया।"], ["Logging…", "खर्च नोंदवत आहोत…", "खर्च दर्ज हो रहा है…"], ["Microphone permission denied. You can type the expense instead.", "मायक्रोफोनची परवानगी नाकारली. तुम्ही खर्च टाइप करू शकता.", "माइक्रोफ़ोन की अनुमति नहीं मिली। आप खर्च टाइप कर सकते हैं।"], ["Too short. Tap and speak again.", "रेकॉर्डिंग खूप लहान आहे. टॅप करून पुन्हा बोला.", "रिकॉर्डिंग बहुत छोटी है। टैप करके फिर से बोलें।"], ["Transcribing with Sarvam…", "Sarvam द्वारे आवाज मजकुरात बदलत आहोत…", "Sarvam के ज़रिए आवाज़ को टेक्स्ट में बदला जा रहा है…"], ["Listening… tap again to stop", "ऐकत आहोत… थांबवण्यासाठी पुन्हा टॅप करा", "सुन रहे हैं… रोकने के लिए फिर से टैप करें"], ["Voice recording is not supported in this browser. Please type it.", "या ब्राउझरमध्ये आवाज रेकॉर्डिंग उपलब्ध नाही. कृपया टाइप करा.", "इस ब्राउज़र में आवाज़ रिकॉर्डिंग उपलब्ध नहीं है। कृपया टाइप करें।"], ["Could not hear you. Try again.", "तुमचा आवाज ऐकू आला नाही. पुन्हा प्रयत्न करा.", "आपकी आवाज़ सुनाई नहीं दी। फिर से कोशिश करें।"], ["Shared message added. Check it and tap log.", "शेअर केलेला संदेश जोडला. तपासा आणि नोंदवा वर टॅप करा.", "शेयर किया गया संदेश जोड़ा गया। जाँचें और दर्ज करें पर टैप करें।"], ["Ready to decide", "निर्णय घेण्यासाठी तयार", "निर्णय लेने के लिए तैयार"], ["Less than 1m left", "1 मिनिटापेक्षा कमी वेळ शिल्लक", "1 मिनट से कम समय शेष"], ["Dropped it (Saved!)", "खरेदी टाळली (बचत झाली!)", "खरीद टाली (बचत हुई!)"], ["Bought it", "विकत घेतले", "खरीद लिया"], ["Stop tracking", "ट्रॅक करणे थांबवा", "ट्रैक करना बंद करें"], ["Expenses exported as CSV", "खर्च CSV म्हणून डाउनलोड केले", "खर्च CSV के रूप में डाउनलोड किए गए"], ["Full backup exported as JSON", "पूर्ण बॅकअप JSON म्हणून डाउनलोड केला", "पूरा बैकअप JSON के रूप में डाउनलोड किया गया"], ["All local data wiped", "डिव्हाइसवरील सर्व डेटा हटवला", "डिवाइस का सारा डेटा हटा दिया गया"], ["Monthly budget must be a positive number.", "मासिक बजेट शून्यापेक्षा जास्त असावे.", "मासिक बजट शून्य से अधिक होना चाहिए।"], ["Enter a name for your savings goal.", "तुमच्या बचत ध्येयाचे नाव लिहा.", "अपने बचत लक्ष्य का नाम लिखें।"], ["Savings target must be a positive number.", "बचतीचे लक्ष्य शून्यापेक्षा जास्त असावे.", "बचत का लक्ष्य शून्य से अधिक होना चाहिए।"], ["Browser storage is unavailable; changes are only kept until you close this page.", "ब्राउझर स्टोरेज उपलब्ध नाही; हे पान बंद करेपर्यंतच बदल राहतील.", "ब्राउज़र स्टोरेज उपलब्ध नहीं है; यह पेज बंद करने तक ही बदलाव रहेंगे।"], ["Budget and savings goal saved", "बजेट आणि बचत ध्येय जतन केले", "बजट और बचत लक्ष्य सहेजा गया"], ["Parked for 24 hours", "24 तासांसाठी थांबवले", "24 घंटे के लिए रोका गया"], ["Parked in the Cooling-Off Vault. Decide again in 24 hours", "खरेदी थांबवली आहे. 24 तासांनंतर पुन्हा निर्णय घ्या", "खरीद रोक दी गई है। 24 घंटे बाद फिर से निर्णय लें"], ["Purchase added to your expenses", "खरेदी तुमच्या खर्चांमध्ये जोडली", "खरीद आपके खर्चों में जोड़ी गई"], ["Removed from the Cooling-Off Vault", "थांबवलेल्या खरेदीतून काढून टाकले", "रोकी गई खरीदारियों से हटाया गया"], ["Stopped tracking this recurring expense", "या नियमित खर्चाचे ट्रॅकिंग थांबवले", "इस नियमित खर्च को ट्रैक करना बंद किया गया"], ["Enter an item name.", "वस्तूचे नाव लिहा.", "वस्तु का नाम लिखें।"], ["Amount must be a positive number.", "रक्कम शून्यापेक्षा जास्त असावी.", "राशि शून्य से अधिक होनी चाहिए।"], ["This expense no longer exists.", "हा खर्च आता अस्तित्वात नाही.", "यह खर्च अब मौजूद नहीं है।"], ["Expense updated", "खर्च अद्ययावत केला", "खर्च अपडेट किया गया"], ["Expense deleted", "खर्च हटवला", "खर्च हटा दिया गया"], ["Enter the item and price.", "वस्तू आणि किंमत लिहा.", "वस्तु और कीमत लिखें।"], ["Settings saved", "सेटिंग्ज जतन केल्या", "सेटिंग्स सहेजी गईं"], ["Sample data loaded", "नमुना डेटा लोड केला", "नमूना डेटा लोड किया गया"], ["Demo data cleared", "डेमो डेटा हटवला", "डेमो डेटा हटा दिया गया"], ["Sharing is not supported here, downloaded the card instead.", "येथे शेअर करणे उपलब्ध नाही, त्याऐवजी कार्ड डाउनलोड केले.", "यहाँ शेयर करना उपलब्ध नहीं है, इसकी जगह कार्ड डाउनलोड किया गया।"], ["Sharing not supported here, downloaded the card instead.", "येथे शेअर करणे उपलब्ध नाही, त्याऐवजी कार्ड डाउनलोड केले.", "यहाँ शेयर करना उपलब्ध नहीं है, इसकी जगह कार्ड डाउनलोड किया गया।"], ["Log a few expenses or skip an impulse purchase. Your personal spending patterns will appear here.", "काही खर्च नोंदवा किंवा अचानक मनात आलेली खरेदी टाळा. तुमच्या खर्चाचे नमुने येथे दिसतील.", "कुछ खर्च दर्ज करें या अचानक मन में आई खरीदारी टालें। आपके खर्च के पैटर्न यहाँ दिखेंगे।"], ["Could not find an amount. Enter the item and amount, for example \"Chai 20\".", "रक्कम सापडली नाही. वस्तू आणि रक्कम लिहा, उदा. \"चहा 20\".", "राशि नहीं मिली। वस्तु और राशि लिखें, जैसे \"चाय 20\"।"], ["Could not find a debit amount in that message.", "त्या संदेशात पैसे कापल्याची रक्कम सापडली नाही.", "उस संदेश में पैसे कटने की राशि नहीं मिली।"], ["That looks like a credit message. PaisaRoast logs spends only.", "हा पैसे जमा झाल्याचा संदेश दिसतो. PaisaRoast फक्त खर्च नोंदवते.", "यह पैसे जमा होने का संदेश लगता है। PaisaRoast केवल खर्च दर्ज करता है।"], ["Emergency Fund", "आपत्कालीन निधी", "आपातकालीन निधि"]];
ROWS.push(
  ["Track spending. Build saving habits.", "खर्च नोंदवा. बचतीची सवय लावा.", "खर्च दर्ज करें। बचत की आदत बनाएँ।"],
  ["Language", "भाषा", "भाषा"],
  ["More", "अधिक", "अधिक"],
  ["Home", "होम", "होम"],
  ["Check", "तपासा", "जाँचें"],
  ["Insights", "विश्लेषण", "विश्लेषण"],
  ["Main navigation", "मुख्य नेव्हिगेशन", "मुख्य नेविगेशन"],
  ["Budget summary", "बजेटचा सारांश", "बजट का सारांश"],
  ["Viewing sample data", "नमुना डेटा दाखवत आहे", "नमूना डेटा दिखाया जा रहा है"],
  ["Say what you spent in your own language.", "तुम्ही काय खर्च केले ते तुमच्या भाषेत सांगा.", "आपने क्या खर्च किया, अपनी भाषा में बताएँ।"],
  ["Local-only mode is on. Type your expense; it stays in this browser.", "फक्त डिव्हाइस मोड सुरू आहे. खर्च टाइप करा; तो याच ब्राउझरमध्ये राहील.", "केवल डिवाइस मोड चालू है। खर्च टाइप करें; यह इसी ब्राउज़र में रहेगा।"],
  ["English, Hinglish and 10 Indian languages", "इंग्रजी, हिंग्लिश आणि १० भारतीय भाषा", "अंग्रेज़ी, हिंग्लिश और 10 भारतीय भाषाएँ"],
  ["Transcript (you can edit it)", "बोललेला मजकूर (बदलू शकता)", "बोला गया विवरण (बदल सकते हैं)"],
  ["e.g. Chai 20", "उदा. चहा 20", "जैसे चाय 20"],
  ["Item and amount, e.g. Chai 20", "वस्तू आणि रक्कम, उदा. चहा 20", "वस्तु और रकम, जैसे चाय 20"],
  ["Save expense", "खर्च जतन करा", "खर्च सहेजें"],
  ["Quick add · tap to save instantly", "झटपट नोंद · जतन करण्यासाठी टॅप करा", "जल्दी जोड़ें · सहेजने के लिए टैप करें"],
  ["Spending feedback", "खर्चाबद्दल सूचना", "खर्च पर सुझाव"],
  ["Listen", "ऐका", "सुनें"],
  ["See all in Insights →", "विश्लेषणात सर्व पहा →", "विश्लेषण में सभी देखें →"],
  ["Your data stays private in this browser. Set your budget or load sample data from More.", "तुमचा डेटा या ब्राउझरमध्ये सुरक्षित राहतो. ‘अधिक’ मधून बजेट ठरवा किंवा नमुना डेटा लोड करा.", "आपका डेटा इसी ब्राउज़र में निजी रहता है। ‘अधिक’ से बजट तय करें या नमूना डेटा लोड करें।"],
  ["See how a purchase affects your budget before you pay.", "पैसे देण्यापूर्वी ही खरेदी तुमच्या बजेटवर कसा परिणाम करेल ते पहा.", "भुगतान से पहले देखें कि यह खरीदारी आपके बजट को कैसे प्रभावित करेगी।"],
  ["Check purchase", "खरेदी तपासा", "खरीदारी जाँचें"],
  ["Skip & save", "खरेदी टाळा आणि वाचवा", "खरीदारी टालें और बचाएँ"],
  ["Savings & goals", "बचत आणि ध्येये", "बचत और लक्ष्य"],
  ["Money saved this month", "या महिन्यात वाचवलेले पैसे", "इस महीने बचाए गए पैसे"],
  ["Spending by category", "वर्गवारीनुसार खर्च", "श्रेणी के अनुसार खर्च"],
  ["This month", "या महिन्यात", "इस महीने"],
  ["Recurring expenses", "नियमित होणारे खर्च", "नियमित खर्च"],
  ["Monthly recurring cost", "दर महिन्याचा नियमित खर्च", "हर महीने का नियमित खर्च"],
  ["Yearly cost", "वार्षिक खर्च", "सालाना खर्च"],
  ["Expense history", "खर्चाचा इतिहास", "खर्चों का इतिहास"],
  ["App language", "ॲपची भाषा", "ऐप की भाषा"],
  ["Choose the language for your feedback and voice guidance.", "सूचना आणि आवाजातील मार्गदर्शनासाठी भाषा निवडा.", "सुझावों और आवाज़ में मार्गदर्शन के लिए भाषा चुनें।"],
  ["Simple Mode", "सोपा मोड", "सरल मोड"],
  ["Feedback style", "सूचना देण्याची पद्धत", "सुझाव देने का तरीका"],
  ["Choose the tone of the tips you receive after logging an expense.", "खर्च नोंदवल्यानंतर मिळणाऱ्या सूचना कोणत्या पद्धतीने हव्यात ते निवडा.", "खर्च दर्ज करने के बाद मिलने वाले सुझाव किस अंदाज़ में चाहिए, चुनें।"],
  ["Feedback style saved", "सूचना देण्याची पद्धत जतन केली", "सुझाव देने का तरीका सहेजा गया"],
  ["Budget & goal", "बजेट आणि ध्येय", "बजट और लक्ष्य"],
  ["Privacy & DPDP", "गोपनीयता आणि DPDP", "गोपनीयता और DPDP"],
  ["Read privacy notice", "गोपनीयता सूचना वाचा", "गोपनीयता सूचना पढ़ें"],
  ["When you use online features, your expense text, voice recording or budget details are sent to the PaisaRoast server and Sarvam AI to create spending feedback, transcribe speech, translate or read replies aloud. The server does not save these records to a database.", "ऑनलाइन सुविधा वापरताना खर्चाबद्दल सूचना तयार करण्यासाठी, बोलणे मजकुरात बदलण्यासाठी, भाषांतर करण्यासाठी किंवा उत्तरे मोठ्याने वाचण्यासाठी तुमच्या खर्चाचा मजकूर, आवाजाचे रेकॉर्डिंग किंवा बजेटची माहिती PaisaRoast सर्व्हर आणि Sarvam AI कडे पाठवली जाते. सर्व्हर या नोंदी डेटाबेसमध्ये जतन करत नाही.", "ऑनलाइन सुविधाओं का उपयोग करने पर खर्च पर सुझाव बनाने, आवाज़ को टेक्स्ट में बदलने, अनुवाद करने या जवाब सुनाने के लिए आपके खर्च का टेक्स्ट, आवाज़ की रिकॉर्डिंग या बजट की जानकारी PaisaRoast सर्वर और Sarvam AI को भेजी जाती है। सर्वर इन रिकॉर्ड को डेटाबेस में सहेजता नहीं है।"],
  ["Your data", "तुमचा डेटा", "आपका डेटा"],
  ["Download a spreadsheet or save a full backup. Exports contain personal financial records, so keep them safe.", "स्प्रेडशीट डाउनलोड करा किंवा संपूर्ण बॅकअप जतन करा. डाउनलोड केलेल्या फाइल्समध्ये तुमच्या वैयक्तिक आर्थिक नोंदी असतात, त्यामुळे त्या सुरक्षित ठेवा.", "स्प्रेडशीट डाउनलोड करें या पूरा बैकअप सहेजें। डाउनलोड की गई फ़ाइलों में आपके निजी वित्तीय रिकॉर्ड होते हैं, इसलिए उन्हें सुरक्षित रखें।"],
  ["Sample data", "नमुना डेटा", "नमूना डेटा"],
  ["Explore PaisaRoast with example expenses and savings.", "उदाहरणादाखल खर्च आणि बचतीच्या नोंदी वापरून PaisaRoast वापरून पहा.", "उदाहरण के तौर पर दिए गए खर्च और बचत के साथ PaisaRoast आज़माएँ।"],
  ["Clear sample data", "नमुना डेटा हटवा", "नमूना डेटा हटाएँ"],
  ["Install app", "ॲप इन्स्टॉल करा", "ऐप इंस्टॉल करें"],
  ["Add PaisaRoast to your home screen or desktop using your browser menu.", "ब्राउझरच्या मेनूमधून PaisaRoast तुमच्या होम स्क्रीनवर किंवा डेस्कटॉपवर जोडा.", "ब्राउज़र के मेनू से PaisaRoast को अपनी होम स्क्रीन या डेस्कटॉप पर जोड़ें।"],
  ["PaisaRoast is installed on this device.", "PaisaRoast या डिव्हाइसवर इन्स्टॉल केले आहे.", "PaisaRoast इस डिवाइस पर इंस्टॉल है।"],
  ["On iPhone or iPad, tap Share, then Add to Home Screen.", "iPhone किंवा iPad वर Share दाबा, नंतर Add to Home Screen निवडा.", "iPhone या iPad पर Share दबाएँ, फिर Add to Home Screen चुनें।"],
  ["Offline guidance", "ऑफलाइन मार्गदर्शन", "ऑफ़लाइन मार्गदर्शन"],
  ["Offline guidance (demo AI limit reached for now, try again later)", "ऑफलाइन मार्गदर्शन (डेमो AI मर्यादा संपली आहे, नंतर प्रयत्न करा)", "ऑफ़लाइन मार्गदर्शन (डेमो AI की सीमा पूरी हो गई है, बाद में कोशिश करें)"],
  ["Offline guidance (Sarvam API: no credits available on this key)", "ऑफलाइन मार्गदर्शन (Sarvam API: या कीवर क्रेडिट उपलब्ध नाहीत)", "ऑफ़लाइन मार्गदर्शन (Sarvam API: इस कुंजी पर क्रेडिट उपलब्ध नहीं हैं)"],
  ["⚠️ SARVAM_API_KEY is not set on the server. Running with built-in offline guidance.", "⚠️ सर्व्हरवर SARVAM_API_KEY सेट केलेली नाही. ॲपमधील ऑफलाइन मार्गदर्शन वापरले जात आहे.", "⚠️ सर्वर पर SARVAM_API_KEY सेट नहीं है। ऐप का ऑफ़लाइन मार्गदर्शन इस्तेमाल हो रहा है।"],
  ["⚠️ Sarvam AI key has no credits right now, so feedback uses built-in offline guidance. Add credits and everything switches back to Sarvam automatically.", "⚠️ Sarvam AI कीवर सध्या क्रेडिट नाहीत, त्यामुळे सूचनांसाठी ऑफलाइन मार्गदर्शन वापरले जात आहे. क्रेडिट जोडल्यावर सर्व काही आपोआप Sarvam वापरण्यास सुरुवात करेल.", "⚠️ Sarvam AI की पर अभी क्रेडिट नहीं हैं, इसलिए सुझावों के लिए ऑफ़लाइन मार्गदर्शन इस्तेमाल हो रहा है। क्रेडिट जोड़ने पर सब कुछ अपने आप फिर से Sarvam का उपयोग करेगा।"]
);
  const dict = new Map();
  for (const [en, mr, hi] of ROWS) dict.set(en, { mr, hi });
  let lang = 'en';
  const textState = new WeakMap();
  const attrState = new WeakMap();
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const pick = (mr, hi) => lang === 'mr' ? mr : hi;
  const A = '(-?₹[\\d,]+(?:\\.\\d+)?)';
  const re = (s) => new RegExp('^' + s.replaceAll('{A}', A) + '$');
  const patterns = [];
  const p = (s, fn) => patterns.push([re(s), fn]);
  const cat = (s) => (dict.has(s) ? dict.get(s)[lang] : s);

  p('Daily limit {A} · (\\d+) days? left', m => pick('दैनिक मर्यादा ' + m[1] + ' · ' + m[2] + ' दिवस शिल्लक', 'दैनिक सीमा ' + m[1] + ' · ' + m[2] + ' दिन शेष'));
  p('(\\d+)-day saving streak', m => pick(m[1] + ' दिवसांची सलग बचत', 'लगातार ' + m[1] + ' दिन की बचत'));
  p('Remaining budget ÷ (\\d+) days? left, including today', m => pick('उर्वरित बजेट ÷ आजसह शिल्लक ' + m[1] + ' दिवस', 'शेष बजट ÷ आज सहित शेष ' + m[1] + ' दिन'));
  p('(\\d+) logged', m => pick(m[1] + ' खर्च नोंदवले', m[1] + ' खर्च दर्ज'));
  p('(\\d+) parked · {A}', m => pick(m[1] + ' खरेदी थांबवल्या · ' + m[2], m[1] + ' खरीदारी रोकी गईं · ' + m[2]));
  p('(\\d+) active', m => pick(m[1] + ' सक्रिय', m[1] + ' सक्रिय'));
  p('Show all (\\d+) expenses', m => pick('सर्व ' + m[1] + ' खर्च दाखवा', 'सभी ' + m[1] + ' खर्च दिखाएँ'));
  p('{A}/mo', m => m[1] + pick('/महिना', '/माह'));
  p('{A}/yr', m => m[1] + pick('/वर्ष', '/वर्ष'));
  p('(.+) · {A}/yr', m => cat(m[1]) + ' · ' + m[2] + pick('/वर्ष', '/वर्ष'));
  p('(\\d+)h (\\d+)m left', m => pick(m[1] + ' तास ' + m[2] + ' मिनिटे शिल्लक', m[1] + ' घंटे ' + m[2] + ' मिनट शेष'));
  p('Edit (.+)', m => pick(m[1] + ' बदला', m[1] + ' बदलें'));
  p('Delete (.+)', m => pick(m[1] + ' हटवा', m[1] + ' हटाएँ'));
  p('Added {A} · (.+)', m => pick(m[1] + ' · ' + m[2] + ' जोडले', m[1] + ' · ' + m[2] + ' जोड़ा गया'));
  p('Saved {A}! Added to Money Saved', m => pick(m[1] + ' वाचवले! बचतीत जोडले', m[1] + ' बचाए! बचत में जोड़े गए'));
  p('Smart skip! {A} added to Money Saved', m => pick('चांगला निर्णय! ' + m[1] + ' बचतीत जोडले', 'अच्छा निर्णय! ' + m[1] + ' बचत में जोड़े गए'));
  p('{A} added to Money Saved', m => pick(m[1] + ' बचतीत जोडले', m[1] + ' बचत में जोड़े गए'));
  p('Detected: {A} · (.+) · (.+)', m => pick('आढळले: ', 'मिला: ') + m[1] + ' · ' + m[2] + ' · ' + cat(m[3]));
  p('Heard: (.+)', m => pick('ऐकले: ', 'सुना: ') + m[1]);
  p('Voice failed: (.+)', m => pick('आवाज प्रक्रिया अयशस्वी: ', 'आवाज़ प्रोसेस नहीं हो सकी: ') + m[1]);
  p('Could not load sample data: (.+)', m => pick('नमुना डेटा लोड करता आला नाही: ', 'नमूना डेटा लोड नहीं हो सका: ') + m[1]);
  p('Could not load data: (.+)', m => pick('डेटा लोड करता आला नाही: ', 'डेटा लोड नहीं हो सका: ') + m[1]);
  p('Sarvam models: (.+)', m => pick('Sarvam मॉडेल्स: ', 'Sarvam मॉडल: ') + m[1].replace(' · key missing', pick(' · की उपलब्ध नाही', ' · कुंजी उपलब्ध नहीं है')));
  p('Offline guidance \\((.+)\\)(.*)', m => cat('Offline guidance') + (m[2] ? pick(' · भाषांतर उपलब्ध नाही', ' · अनुवाद उपलब्ध नहीं है') : ''));
  p('(Analysed by Sarvam LLM|Offline guidance) · translation unavailable', m => cat(m[1]) + pick(' · भाषांतर उपलब्ध नाही', ' · अनुवाद उपलब्ध नहीं है'));
  p('(Strict Indian Parent|Sarcastic Best Friend|Calm Financial Coach)? · (voice|UPI SMS|typed)', m => (m[1] ? cat(m[1]) : '') + ' · ' + ({ voice: pick('आवाज', 'आवाज़'), 'UPI SMS': 'UPI SMS', typed: pick('टाइप केलेले', 'टाइप किया गया') }[m[2]]));
  p('{A} · (.+)', m => {
    const parts = m[2].split(' · ');
    if (parts.length > 1) parts[parts.length - 1] = cat(parts[parts.length - 1]);
    return m[1] + ' · ' + parts.join(' · ');
  });

  p('([\\d.]+)% of your monthly budget', m => pick('तुमच्या मासिक बजेटच्या ' + m[1] + '%', 'आपके मासिक बजट का ' + m[1] + '%'));
  // Habit guidance
  p('You are {A} over this month’s budget\\. Consider limiting non-essential spending for the remaining (\\d+) days?\\.', m => pick('तुमचा खर्च या महिन्याच्या बजेटपेक्षा ' + m[1] + ' जास्त आहे. उर्वरित ' + m[2] + ' दिवस अनावश्यक खर्च कमी करण्याचा विचार करा.', 'आपका खर्च इस महीने के बजट से ' + m[1] + ' अधिक है। शेष ' + m[2] + ' दिनों में गैर-ज़रूरी खर्च कम करने पर विचार करें।'));
  p('You have used (\\d+)% of your monthly budget, with {A} left\\.', m => pick('तुम्ही मासिक बजेटपैकी ' + m[1] + '% वापरले आहे. ' + m[2] + ' शिल्लक आहेत.', 'आपने मासिक बजट का ' + m[1] + '% उपयोग कर लिया है। ' + m[2] + ' शेष हैं।'));
  p('(.+) is your top spending category over the last 7 days: {A} across (\\d+) expenses?\\.(?: Cutting a quarter of the non-essential spending here could free up about {A} per week\\.)?', m =>
    pick('मागील 7 दिवसांत तुमचा सर्वाधिक खर्च ' + cat(m[1]) + ' या प्रकारात झाला: ' + m[3] + ' खर्चांमध्ये ' + m[2] + '.' + (m[4] ? ' येथील अनावश्यक खर्च एक चतुर्थांश कमी केल्यास दर आठवड्याला सुमारे ' + m[4] + ' वाचू शकतात.' : ''),
         'पिछले 7 दिनों में आपका सबसे ज़्यादा खर्च ' + cat(m[1]) + ' श्रेणी में हुआ: ' + m[3] + ' खर्चों में ' + m[2] + '।' + (m[4] ? ' यहाँ गैर-ज़रूरी खर्च एक चौथाई कम करने से हर हफ्ते लगभग ' + m[4] + ' बच सकते हैं।' : '')));
  p('(\\d+) non-essential expenses? worth {A} happened late at night \\(between 9 PM and 5 AM IST\\) in the last 7 days\\. Try parking your next late-night purchase in the Cooling-Off Vault\\.', m => pick('मागील 7 दिवसांत रात्री उशिरा (रात्री 9 ते सकाळी 5, IST) ' + m[2] + ' किमतीचे ' + m[1] + ' अनावश्यक खर्च झाले. पुढच्या वेळी रात्रीची खरेदी 24 तासांसाठी थांबवून पहा.', 'पिछले 7 दिनों में देर रात (रात 9 से सुबह 5 बजे, IST) ' + m[2] + ' के ' + m[1] + ' गैर-ज़रूरी खर्च हुए। अगली बार देर रात की खरीदारी को 24 घंटे के लिए रोककर देखें।'));
  p('Recurring payments add up to {A}/month, or {A}/year\\. The largest is (.+) at {A}/month\\. Review any subscription you no longer use\\.', m => pick('नियमित खर्च दर महिन्याला ' + m[1] + ', म्हणजे वर्षाला ' + m[2] + ' आहेत. सर्वात मोठा खर्च ' + m[3] + ' साठी दर महिन्याला ' + m[4] + ' आहे. तुम्ही आता वापरत नसलेल्या सबस्क्रिप्शनचा आढावा घ्या.', 'नियमित खर्च हर महीने ' + m[1] + ', यानी सालाना ' + m[2] + ' हैं। सबसे बड़ा खर्च ' + m[3] + ' पर हर महीने ' + m[4] + ' है। जिन सब्सक्रिप्शन का अब उपयोग नहीं करते, उनकी समीक्षा करें।'));
  p('(\\d+) cooling-off items? (?:is|are) ready for a decision \\(({A})\\)\\. Do you still need (?:it|them)\\?'.replace('{A}', A), m => pick(m[1] + ' थांबवलेल्या खरेदींवर (' + m[2] + ') निर्णय घेण्याची वेळ झाली आहे. तुम्हाला अजूनही त्यांची गरज आहे का?', m[1] + ' रोकी गई खरीदारियों (' + m[2] + ') पर निर्णय लेने का समय है। क्या आपको अब भी इनकी ज़रूरत है?'));
  p('You paused {A} of purchases\\. Wait for the 24-hour timer before deciding\\.', m => pick('तुम्ही ' + m[1] + ' च्या खरेदी थांबवल्या आहेत. निर्णय घेण्यापूर्वी 24 तास पूर्ण होण्याची वाट पहा.', 'आपने ' + m[1] + ' की खरीदारियाँ रोकी हैं। निर्णय लेने से पहले 24 घंटे पूरे होने दें।'));
  p('(\\d+)-day saving streak! You have avoided {A} of purchases in total\\. (?:{A} to go for (.+)|You have reached your (.+) target)\\.', m => pick(m[1] + ' दिवसांपासून सलग बचत! तुम्ही एकूण ' + m[2] + ' च्या खरेदी टाळल्या आहेत. ' + (m[3] ? cat(m[4]) + ' साठी आणखी ' + m[3] + ' बाकी आहेत.' : 'तुम्ही ' + cat(m[5]) + ' हे लक्ष्य गाठले आहे.'), m[1] + ' दिनों से लगातार बचत! आपने कुल ' + m[2] + ' की खरीदारियाँ टाली हैं। ' + (m[3] ? cat(m[4]) + ' के लिए अभी ' + m[3] + ' बाकी हैं।' : 'आपने ' + cat(m[5]) + ' का लक्ष्य पूरा कर लिया है।')));
  p('You have saved {A} by skipping purchases before\\. Skipping one unnecessary purchase today starts a new saving streak\\.', m => pick('आधी खरेदी टाळून तुम्ही ' + m[1] + ' वाचवले आहेत. आज एक अनावश्यक खरेदी टाळून बचतीची नवी सुरुवात करा.', 'पहले खरीदारियाँ टालकर आपने ' + m[1] + ' बचाए हैं। आज एक गैर-ज़रूरी खरीदारी टालकर बचत की नई शुरुआत करें।'));

  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MR_MONTHS = ['जानेवारी','फेब्रुवारी','मार्च','एप्रिल','मे','जून','जुलै','ऑगस्ट','सप्टेंबर','ऑक्टोबर','नोव्हेंबर','डिसेंबर'];
  const HI_MONTHS = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
  const DAYS = { Mon:['सोम','सोम'], Tue:['मंगळ','मंगल'], Wed:['बुध','बुध'], Thu:['गुरु','गुरु'], Fri:['शुक्र','शुक्र'], Sat:['शनि','शनि'], Sun:['रवि','रवि'] };

  function lookup(s) {
    if (dict.has(s)) return dict.get(s)[lang];
    for (const [r, fn] of patterns) {
      const m = s.match(r);
      if (m) return fn(m);
    }
    return null;
  }

  function translate(value) {
    if (value == null) return value;
    const str = String(value);
    if (lang !== 'mr' && lang !== 'hi') return str;
    const key = str.replace(/\s+/g, ' ').trim();
    if (!key) return str;
    let out = lookup(key);
    if (out == null) {
      const lead = key.match(/^(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+\s*/u);
      const tail = key.match(/\s*(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+$/u);
      const start = lead ? lead[0].length : 0;
      const end = tail && key.length - tail[0].length > start ? key.length - tail[0].length : key.length;
      if (start || end < key.length) {
        const inner = lookup(key.slice(start, end).trim());
        if (inner != null) out = key.slice(0, start) + inner + key.slice(end);
      }
    }
    if (out == null) return str;
    const before = str.match(/^\s*/)[0];
    const after = str.match(/\s*$/)[0];
    return before + out + after;
  }

  const SKIP = 'script,style,canvas,textarea,[data-no-translate],#langSelect option,#langSelect2 option,#roastText,#roastTip,#buyRoast,#buyTip,#buyAlt,.item .t,#coolingList .habit-item-head .m';

  function special(node, original, parent) {
    if (lang !== 'mr' && lang !== 'hi') return original;
    if (parent.id === 'monthLabel') {
      const m = original.match(/^([A-Za-z]+) (\d{4})$/);
      const i = m ? MONTHS.indexOf(m[1]) : -1;
      if (i >= 0) return (lang === 'mr' ? MR_MONTHS : HI_MONTHS)[i] + ' ' + m[2];
    }
    if (parent.matches('.trend .d') && DAYS[original.trim()]) return DAYS[original.trim()][lang === 'mr' ? 0 : 1];
    if (parent.matches('#expenseList .m, #recentExpenseList .m, #skipList .m')) {
      let s = original.replace(/ · sample/, pick(' · नमुना', ' · नमूना'));
      s = s.replace(/(\d{1,2}) ([A-Za-z]{3})(?= ·|$)/, (all, d, mon) => {
        const i = MONTHS.findIndex(x => x.slice(0, 3) === mon);
        return i < 0 ? all : d + ' ' + (lang === 'mr' ? MR_MONTHS : HI_MONTHS)[i];
      });
      if (s !== original || /\d{1,2} [A-Za-z]{3}/.test(original)) return s;
    }
    if (parent.id === 'buyMeta') {
      return original.replace(/(\d+(?:\.\d+)?)% of remaining budget/, (a, n) => pick('उर्वरित बजेटच्या ' + n + '%', 'शेष बजट का ' + n + '%'))
        .replace(/(\d+(?:\.\d+)?) days? of daily budget/, (a, n) => pick('दैनिक बजेटचे ' + n + ' दिवस', 'दैनिक बजट के ' + n + ' दिन'));
    }
    return translate(original);
  }

  function doText(node) {
    const parent = node.parentElement;
    if (!parent || parent.closest(SKIP)) return;
    let st = textState.get(node);
    if (!st || node.data !== st.rendered) {
      st = { original: node.data, rendered: node.data };
      textState.set(node, st);
    }
    let out;
    if (parent.id === 'habitGoalTitle') {
      // Only the default goal name is translated for display; custom names stay as entered.
      out = st.original === '🎯 Emergency Fund' ? translate(st.original) : st.original;
    } else out = special(node, st.original, parent);
    st.rendered = out;
    if (node.data !== out) node.data = out;
  }

  function doAttrs(el) {
    if (el.closest('[data-no-translate]')) return;
    let map = attrState.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      if (!map) { map = {}; attrState.set(el, map); }
      const cur = el.getAttribute(a);
      if (!map[a] || cur !== map[a].rendered) map[a] = { original: cur, rendered: cur };
      const out = translate(map[a].original);
      map[a].rendered = out;
      if (cur !== out) el.setAttribute(a, out);
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    doAttrs(root);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) doText(n); else doAttrs(n);
    }
  }

  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') doText(r.target);
      else if (r.type === 'attributes') doAttrs(r.target);
      else r.addedNodes.forEach(walk);
    }
    observer.takeRecords();
  });

  function setLanguage(code) {
    const primary = String(code || 'en-IN').split('-')[0];
    const htmlLang = primary === 'od' ? 'or' : primary;
    document.documentElement.lang = htmlLang;
    const next = primary === 'mr' || primary === 'hi' ? primary : 'en';
    lang = next;
    walk(document.body);
    observer.takeRecords();
  }

  function start() {
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);

  window.PaisaI18n = { setLanguage, t: translate, apply: () => { walk(document.body); observer.takeRecords(); } };
})();
