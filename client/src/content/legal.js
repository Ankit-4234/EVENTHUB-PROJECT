// Text for the FAQ, Privacy policy and Terms pages, in English and Nepali.
// {email} is replaced with CONTACT_EMAIL (see src/config.js).
// This is a plain-language policy written for a student project. If EventHub
// ever handles real money or many users, have a lawyer review it.

export const FAQ = [
  {
    q: { en: "How do I get a ticket?", ne: "टिकट कसरी पाउने?" },
    a: {
      en: "Open an event and press Get free ticket. If the event is paid, scan the host's payment QR, pay, upload a screenshot of the payment and send your request. Each person can hold one ticket per event.",
      ne: "कुनै कार्यक्रम खोलेर “निःशुल्क टिकट लिनुहोस्” थिच्नुहोस्। कार्यक्रम सशुल्क भए आयोजकको भुक्तानी QR स्क्यान गरी भुक्तानी गर्नुहोस्, भुक्तानीको स्क्रिनसट अपलोड गरेर अनुरोध पठाउनुहोस्। एक कार्यक्रममा एक व्यक्तिले एउटा मात्र टिकट लिन सक्छ।",
    },
  },
  {
    q: { en: "Does EventHub take my money?", ne: "के EventHub ले मेरो पैसा लिन्छ?" },
    a: {
      en: "No. EventHub never handles money. You pay the host directly using their QR (eSewa, Khalti, a bank and so on). The site only keeps your screenshot so the host can check it. Refunds are arranged between you and the host.",
      ne: "होइन। EventHub ले पैसा छुँदैन। तपाईंले आयोजकको QR (eSewa, Khalti, बैंक आदि) मार्फत सिधै आयोजकलाई भुक्तानी गर्नुहुन्छ। आयोजकले जाँच गर्न सकून् भनेर साइटले तपाईंको स्क्रिनसट मात्र राख्छ। रिफन्ड तपाईं र आयोजकबीच मिलाउनुपर्छ।",
    },
  },
  {
    q: { en: "Why is my request pending?", ne: "मेरो अनुरोध किन बाँकी छ?" },
    a: {
      en: "The host has to check that your payment arrived before approving it. You get a notification and an email when they accept or reject it. If it takes long, message the host from the event page.",
      ne: "आयोजकले तपाईंको भुक्तानी आएको जाँचेपछि मात्र स्वीकृत गर्छन्। उनीहरूले स्वीकार वा अस्वीकार गरेपछि तपाईंले सूचना र इमेल पाउनुहुन्छ। ढिलो भए कार्यक्रम पेजबाट आयोजकलाई सन्देश पठाउनुहोस्।",
    },
  },
  {
    q: { en: "My payment was rejected. What now?", ne: "मेरो भुक्तानी अस्वीकार भयो। अब के गर्ने?" },
    a: {
      en: "Read the reason the host gave, then send a new screenshot from the event page, or message the host to sort it out.",
      ne: "आयोजकले दिएको कारण पढ्नुहोस्, अनि कार्यक्रम पेजबाट नयाँ स्क्रिनसट पठाउनुहोस् वा आयोजकलाई सन्देश गरेर समाधान गर्नुहोस्।",
    },
  },
  {
    q: { en: "Can I cancel my ticket?", ne: "के म आफ्नो टिकट रद्द गर्न सक्छु?" },
    a: {
      en: "Yes. Open the event and press Cancel ticket. The seat goes back to other people. If you already paid, ask the host for a refund, because EventHub cannot return money.",
      ne: "सक्नुहुन्छ। कार्यक्रम खोलेर “टिकट रद्द गर्नुहोस्” थिच्नुहोस्। सिट अरूका लागि खुल्छ। पहिले नै भुक्तानी गरिसक्नुभएको भए आयोजकसँग रिफन्ड माग्नुहोस्, किनकि EventHub ले पैसा फिर्ता गर्न सक्दैन।",
    },
  },
  {
    q: { en: "How do I host an event?", ne: "कार्यक्रम कसरी आयोजना गर्ने?" },
    a: {
      en: "Create an account, press Host an event, fill in the details and publish. For a paid event you must add your payment QR. Then review payment requests from your dashboard under Pending payments.",
      ne: "खाता बनाउनुहोस्, “कार्यक्रम आयोजना गर्नुहोस्” थिच्नुहोस्, विवरण भरेर प्रकाशित गर्नुहोस्। सशुल्क कार्यक्रमका लागि आफ्नो भुक्तानी QR थप्नैपर्छ। त्यसपछि ड्यासबोर्डको “बाँकी भुक्तानी” मा अनुरोधहरू हेर्नुहोस्।",
    },
  },
  {
    q: { en: "How do referral links work?", ne: "रेफरल लिङ्कले कसरी काम गर्छ?" },
    a: {
      en: "On any event page, copy your personal link from Invite friends and share it. When someone joins through it, you and the host get a notification, and the host sees who brought whom.",
      ne: "कुनै पनि कार्यक्रम पेजमा “साथीहरूलाई बोलाउनुहोस्” बाट आफ्नो व्यक्तिगत लिङ्क कपी गरी साझा गर्नुहोस्। कसैले त्यही लिङ्कबाट सहभागी भएमा तपाईं र आयोजक दुवैले सूचना पाउनुहुन्छ, र आयोजकले कसले कसलाई ल्यायो भनी देख्न सक्छन्।",
    },
  },
  {
    q: { en: "Can I change the background of my event page?", ne: "के म आफ्नो कार्यक्रम पेजको पृष्ठभूमि बदल्न सक्छु?" },
    a: {
      en: "Yes, if you are the host. Open your event, find the Page background card, choose a picture and set how dark it should be. Everyone who opens the event will see it.",
      ne: "आयोजक हुनुहुन्छ भने सक्नुहुन्छ। आफ्नो कार्यक्रम खोलेर “पेजको पृष्ठभूमि” कार्डमा तस्बिर छान्नुहोस् र कति गाढा हुने भनेर मिलाउनुहोस्। कार्यक्रम खोल्ने सबैले त्यो देख्छन्।",
    },
  },
  {
    q: { en: "I did not get an email.", ne: "मैले इमेल पाइनँ।" },
    a: {
      en: "Check your spam or promotions folder first. Emails come from a new sender, so they can land there at first. Also make sure emails are switched on in Settings and that you used the same address you registered with.",
      ne: "पहिले स्प्याम वा प्रमोसन फोल्डर हेर्नुहोस्। इमेल नयाँ प्रेषकबाट आउने भएकाले सुरुमा त्यहाँ पर्न सक्छ। साथै सेटिङमा इमेल खुला छ कि छैन र दर्ता गर्दा प्रयोग गरेकै ठेगाना हो कि होइन जाँच्नुहोस्।",
    },
  },
  {
    q: { en: "I forgot my password.", ne: "मैले पासवर्ड बिर्सें।" },
    a: {
      en: "On the Log in page press Forgot your password? and enter your email. We send a link that works for one hour and only once.",
      ne: "लगइन पेजमा “पासवर्ड बिर्सनुभयो?” थिचेर आफ्नो इमेल हाल्नुहोस्। हामी एक घण्टासम्म र एक पटक मात्र चल्ने लिङ्क पठाउँछौं।",
    },
  },
  {
    q: { en: "How do I report a problem or an inappropriate event?", ne: "समस्या वा अनुचित कार्यक्रमबारे कसरी जानकारी दिने?" },
    a: {
      en: "Email us at {email}. Admins can remove events and comments that break the rules and can suspend accounts.",
      ne: "हामीलाई {email} मा इमेल गर्नुहोस्। नियम तोड्ने कार्यक्रम र टिप्पणी हटाउन र खाता निलम्बन गर्न एडमिनहरूले सक्छन्।",
    },
  },
];

export const PRIVACY = {
  updated: { en: "Last updated: December 2026", ne: "पछिल्लो अद्यावधिक: डिसेम्बर २०२६" },
  sections: [
    {
      h: { en: "Who we are", ne: "हामी को हौं" },
      p: {
        en: ["EventHub is a student project made by Ankit Wosti in Kathmandu, Nepal. If you have a question about your data, email {email}."],
        ne: ["EventHub काठमाडौं, नेपालका अङ्कित वोस्तीले बनाएको विद्यार्थी परियोजना हो। तपाईंको डाटाबारे कुनै प्रश्न भए {email} मा इमेल गर्नुहोस्।"],
      },
    },
    {
      h: { en: "What we collect", ne: "हामी के संकलन गर्छौं" },
      p: {
        en: [
          "Account: your name, your email address and your password. The password is stored only as a scrambled hash, so nobody can read it.",
          "Activity: events you host, tickets and payment requests, comments, messages, notifications and the referral links you used.",
          "Payment proof: the screenshot and reference you upload when you request a paid ticket, and the payment QR image a host uploads.",
        ],
        ne: [
          "खाता: तपाईंको नाम, इमेल ठेगाना र पासवर्ड। पासवर्ड बटारिएको (हास) रूपमा मात्र राखिन्छ, त्यसैले कसैले पढ्न सक्दैन।",
          "गतिविधि: तपाईंले आयोजना गरेका कार्यक्रम, टिकट र भुक्तानी अनुरोध, टिप्पणी, सन्देश, सूचना र तपाईंले प्रयोग गरेका रेफरल लिङ्क।",
          "भुक्तानीको प्रमाण: सशुल्क टिकट माग्दा तपाईंले अपलोड गर्ने स्क्रिनसट र सन्दर्भ, र आयोजकले अपलोड गर्ने भुक्तानी QR तस्बिर।",
        ],
      },
    },
    {
      h: { en: "How we use it", ne: "हामी यसलाई कसरी प्रयोग गर्छौं" },
      p: {
        en: ["We use your data only to run EventHub: showing events, issuing tickets, letting hosts check payments, sending the emails you need, and keeping the site safe. We do not sell your data and we do not show ads."],
        ne: ["हामी तपाईंको डाटा EventHub चलाउन मात्र प्रयोग गर्छौं: कार्यक्रम देखाउन, टिकट जारी गर्न, आयोजकलाई भुक्तानी जाँच्न दिन, तपाईंलाई चाहिने इमेल पठाउन र साइट सुरक्षित राख्न। हामी तपाईंको डाटा बेच्दैनौं र विज्ञापन देखाउँदैनौं।"],
      },
    },
    {
      h: { en: "Who can see what", ne: "कसले के देख्न सक्छ" },
      list: {
        en: [
          "Your name is shown on events you host and on your comments.",
          "A host can see the name, ticket code and referral of people who hold a ticket to their event.",
          "A payment screenshot is shown only to the host of that event.",
          "A message is seen only by the two people in the conversation.",
          "Admins can see events, comments and accounts (name and email) so they can remove content that breaks the rules.",
          "The person who runs the site has technical access to the database.",
        ],
        ne: [
          "तपाईंको नाम तपाईंले आयोजना गरेका कार्यक्रम र टिप्पणीमा देखिन्छ।",
          "आयोजकले आफ्नो कार्यक्रमको टिकट भएका मानिसहरूको नाम, टिकट कोड र रेफरल देख्न सक्छन्।",
          "भुक्तानीको स्क्रिनसट त्यही कार्यक्रमका आयोजकलाई मात्र देखिन्छ।",
          "सन्देश कुराकानीमा भएका दुई जनाले मात्र देख्छन्।",
          "नियम तोड्ने सामग्री हटाउन एडमिनहरूले कार्यक्रम, टिप्पणी र खाता (नाम र इमेल) देख्न सक्छन्।",
          "साइट चलाउने व्यक्तिसँग डाटाबेसमा प्राविधिक पहुँच हुन्छ।",
        ],
      },
    },
    {
      h: { en: "Services we use", ne: "हामीले प्रयोग गर्ने सेवाहरू" },
      p: {
        en: ["These services handle data for us: MongoDB Atlas (database), Render (server), Vercel (website), Brevo (sends emails, so it receives your email address and the message) and Google Fonts (your browser downloads fonts from Google)."],
        ne: ["यी सेवाहरूले हाम्रो तर्फबाट डाटा सम्हाल्छन्: MongoDB Atlas (डाटाबेस), Render (सर्भर), Vercel (वेबसाइट), Brevo (इमेल पठाउँछ, त्यसैले तपाईंको इमेल ठेगाना र सन्देश पाउँछ) र Google Fonts (तपाईंको ब्राउजरले Google बाट फन्ट डाउनलोड गर्छ)।"],
      },
    },
    {
      h: { en: "Cookies and local storage", ne: "कुकी र लोकल स्टोरेज" },
      p: {
        en: ["EventHub uses no tracking or advertising cookies. Your browser's local storage keeps your login and your settings (theme, language, text size). Logging out removes the login."],
        ne: ["EventHub ले ट्र्याकिङ वा विज्ञापन कुकीहरू प्रयोग गर्दैन। तपाईंको ब्राउजरको लोकल स्टोरेजले तपाईंको लगइन र सेटिङ (थिम, भाषा, अक्षरको आकार) राख्छ। लग आउट गर्दा लगइन हट्छ।"],
      },
    },
    {
      h: { en: "How long we keep it", ne: "हामी कति समय राख्छौं" },
      p: {
        en: ["Notifications delete themselves after 60 days. Deleting an event also deletes its tickets, payment screenshots, messages and notifications. Accounts stay until you ask us to delete them."],
        ne: ["सूचनाहरू ६० दिनपछि आफैं मेटिन्छन्। कार्यक्रम मेट्दा त्यसका टिकट, भुक्तानी स्क्रिनसट, सन्देश र सूचना पनि मेटिन्छन्। तपाईंले मेट्न भनेसम्म खाता रहन्छ।"],
      },
    },
    {
      h: { en: "Your choices", ne: "तपाईंका विकल्प" },
      p: {
        en: ["In Settings you can change your name and password, turn emails off, and log out of all devices. To delete your account or ask what we hold about you, email {email}."],
        ne: ["सेटिङमा तपाईं आफ्नो नाम र पासवर्ड बदल्न, इमेल बन्द गर्न र सबै उपकरणबाट लग आउट गर्न सक्नुहुन्छ। खाता मेट्न वा हामीसँग तपाईंको के छ भनी सोध्न {email} मा इमेल गर्नुहोस्।"],
      },
    },
    {
      h: { en: "Security", ne: "सुरक्षा" },
      p: {
        en: ["We protect data with https, hashed passwords, request limits and moderation tools. No website is perfectly safe, so if you find a problem please tell us at {email}."],
        ne: ["हामी https, हास गरिएका पासवर्ड, अनुरोध सीमा र मोडरेसन उपकरणले डाटा जोगाउँछौं। कुनै पनि वेबसाइट पूर्ण सुरक्षित हुँदैन, त्यसैले समस्या भेटे {email} मा हामीलाई जानकारी दिनुहोस्।"],
      },
    },
    {
      h: { en: "Children", ne: "बालबालिका" },
      p: {
        en: ["EventHub is not aimed at young children. If you think a child has made an account, email us and we will look into it."],
        ne: ["EventHub साना बालबालिकाका लागि होइन। कुनै बालकले खाता बनाएको छ भन्ने लागे हामीलाई इमेल गर्नुहोस्, हामी जाँच गर्छौं।"],
      },
    },
    {
      h: { en: "Changes", ne: "परिवर्तन" },
      p: {
        en: ["We may update this policy. The date at the top shows when it last changed."],
        ne: ["हामी यो नीति अद्यावधिक गर्न सक्छौं। माथिको मितिले पछिल्लो पटक कहिले परिवर्तन भएको देखाउँछ।"],
      },
    },
  ],
};

export const TERMS = {
  updated: { en: "Last updated: December 2026", ne: "पछिल्लो अद्यावधिक: डिसेम्बर २०२६" },
  sections: [
    {
      h: { en: "Using EventHub", ne: "EventHub प्रयोग गर्ने" },
      p: {
        en: ["Give true information when you register, keep your password private, and use one account for yourself. You are responsible for what happens in your account."],
        ne: ["दर्ता गर्दा सही जानकारी दिनुहोस्, पासवर्ड गोप्य राख्नुहोस्, र आफ्नै लागि एउटा खाता मात्र प्रयोग गर्नुहोस्। तपाईंको खातामा हुने कुराको जिम्मेवारी तपाईंकै हो।"],
      },
    },
    {
      h: { en: "Events and hosts", ne: "कार्यक्रम र आयोजक" },
      p: {
        en: ["Hosts are responsible for their events: the details being true, the safety of guests, and any refunds. EventHub does not organise events. Events that are illegal, harmful, hateful, sexual, misleading or scams are not allowed."],
        ne: ["आयोजकहरू आफ्ना कार्यक्रमका लागि जिम्मेवार हुन्छन्: विवरण सत्य हुनु, सहभागीको सुरक्षा र कुनै पनि रिफन्ड। EventHub ले कार्यक्रम आयोजना गर्दैन। गैरकानुनी, हानिकारक, घृणा फैलाउने, यौनजन्य, भ्रामक वा ठगी गर्ने कार्यक्रम अनुमति छैन।"],
      },
    },
    {
      h: { en: "Tickets and payments", ne: "टिकट र भुक्तानी" },
      p: {
        en: [
          "EventHub does not handle money. For paid events you pay the host directly and upload a screenshot as proof. The host decides whether to accept the payment.",
          "Refunds and disagreements about payments are between you and the host. Uploading a fake or edited payment screenshot is fraud and can get your account suspended.",
        ],
        ne: [
          "EventHub ले पैसा सम्हाल्दैन। सशुल्क कार्यक्रममा तपाईं सिधै आयोजकलाई भुक्तानी गर्नुहुन्छ र प्रमाणका रूपमा स्क्रिनसट अपलोड गर्नुहुन्छ। भुक्तानी स्वीकार गर्ने कि नगर्ने आयोजकले निर्णय गर्छन्।",
          "रिफन्ड र भुक्तानीबारेको मतभेद तपाईं र आयोजकबीचको कुरा हो। नक्कली वा सम्पादन गरिएको भुक्तानी स्क्रिनसट अपलोड गर्नु ठगी हो र त्यसले तपाईंको खाता निलम्बन हुन सक्छ।",
        ],
      },
    },
    {
      h: { en: "Content you post", ne: "तपाईंले पोस्ट गर्ने सामग्री" },
      p: {
        en: ["You keep ownership of what you post (events, pictures, comments, messages). You allow EventHub to show it on the site. Do not post other people's private information or anything you do not have the right to share."],
        ne: ["तपाईंले पोस्ट गरेको सामग्री (कार्यक्रम, तस्बिर, टिप्पणी, सन्देश) को स्वामित्व तपाईंकै रहन्छ। तपाईं EventHub लाई त्यो साइटमा देखाउन अनुमति दिनुहुन्छ। अरूको निजी जानकारी वा साझा गर्ने अधिकार नभएको कुनै पनि सामग्री पोस्ट नगर्नुहोस्।"],
      },
    },
    {
      h: { en: "Moderation", ne: "मोडरेसन" },
      p: {
        en: ["Admins can remove events, comments and pictures that break these rules and can suspend accounts, especially for repeated or serious problems."],
        ne: ["यी नियम तोड्ने कार्यक्रम, टिप्पणी र तस्बिर एडमिनहरूले हटाउन सक्छन् र विशेषगरी दोहोरिएका वा गम्भीर समस्यामा खाता निलम्बन गर्न सक्छन्।"],
      },
    },
    {
      h: { en: "No guarantees", ne: "कुनै ग्यारेन्टी छैन" },
      p: {
        en: ["EventHub is a student project provided as it is. It can go offline, and we cannot promise it will always be free of mistakes. We are not responsible for what happens at events or for money you pay a host."],
        ne: ["EventHub एउटा विद्यार्थी परियोजना हो र जस्तो छ त्यस्तै उपलब्ध गराइएको छ। यो अफलाइन हुन सक्छ र सधैं गल्तीरहित हुने प्रतिज्ञा हामी गर्न सक्दैनौं। कार्यक्रममा हुने कुरा वा तपाईंले आयोजकलाई तिरेको पैसाको जिम्मेवारी हामी लिँदैनौं।"],
      },
    },
    {
      h: { en: "Changes and contact", ne: "परिवर्तन र सम्पर्क" },
      p: {
        en: ["We may update these terms. Questions or problems: {email}."],
        ne: ["हामी यी सर्त अद्यावधिक गर्न सक्छौं। प्रश्न वा समस्या: {email}।"],
      },
    },
  ],
};
