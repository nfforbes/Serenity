/**
 * Public mental health topic pages — education + virtual care CTA.
 * Content is general information, not a diagnosis or crisis service.
 */

export const MENTAL_HEALTH_TOPICS = {
  mentalHealth: {
    path: '/mental-health',
    navLabel: 'Mental health',
    h1: 'Mental Health Care in Jamaica',
    image: '/images/mh-topic-mental-health.png',
    imageAlt: 'Calm room with soft morning light, representing peaceful mental health care',
    lead:
      'Serenitì by LuKaria offers virtual mental health care across Jamaica. We help you understand symptoms, explore treatment options, and build a personalized plan to promote lasting emotional wellbeing, with compassion and clinical rigor',
    schemaType: 'MedicalWebPage',
    schemaName: 'Mental health care Jamaica',
    schemaDescription:
      'Personalized virtual mental health care in Jamaica with Dr. Kadria Fairclough at Serenitì by LuKaria.',
    cards: [
      {
        title: 'What we mean by mental health',
        body: 'Mental health includes how you think, feel, and cope with daily life. Challenges can be temporary or ongoing,and seeking help is a sign of strength, not weakness.',
      },
      {
        title: 'Who may benefit',
        body: 'Anyone wanting confidential, evidence-based support for mood, anxiety, stress, or other mental health concerns, without needing to wait in an office or clinic.',
      },
      {
        title: 'How care works',
        body: 'Book a virtual consultation, share your history, and work with a physician on education, lifestyle supports, and treatment options tailored to you.',
      },
    ],
    sections: [
     
      {
        title: 'Conditions we treat',
        body: 'Serenitì by LuKaria offers comprehensive mental health and psychiatric care for a range of concerns, including depression and anxiety. Through physician-guided virtual consultations across Jamaica, we take the time to understand what you’re experiencing and how it’s affecting your daily life. Together, we develop a treatment plan tailored to your needs, with ongoing support and follow-up as appropriate.',
      },
    ],
    related: [
      { label: 'Depression', href: '/depression' },
      { label: 'Anxiety', href: '/anxiety' },
      { label: 'Bipolar disorder', href: '/bipolar-disorder' },
      { label: 'Schizophrenia', href: '/schizophrenia' },
      { label: 'Suicide prevention', href: '/suicide-prevention' },
    ],
  },
  depression: {
    path: '/depression',
    navLabel: 'Depression',
    h1: 'Depression Support & Care',
    image: '/images/Man_sitting_holding_head_9d5b2c6e.webp',
    imageAlt: 'Soft dawn light over a calm ocean horizon, suggesting hope and renewal',
    lead:
      'Depression can affect energy, sleep, appetite, concentration, and how you see yourself and the future. Serenitì by LuKaria provides virtual, personalized consultations to help you understand symptoms and explore evidence-based next steps.',
    schemaType: 'MedicalWebPage',
    schemaName: 'Depression care Jamaica',
    schemaDescription:
      'Learn about depression symptoms and personalized virtual care in Jamaica at Serenitì by LuKaria.',
    cards: [
      {
        title: 'Common signs',
        body: 'Persistent low mood, loss of interest, changes in sleep or appetite, fatigue, difficulty concentrating, feelings of worthlessness, or thoughts that life is not worth living.',
      },
      {
        title: 'Why assessment matters',
        body: 'Depression can look different from person to person and may overlap with medical conditions, medications, or other mental health concerns. A clinical conversation helps clarify what is going on.',
      },
      {
        title: 'Care approaches',
        body: 'Depending on your needs, plans may include therapy referrals, lifestyle supports, medication when appropriate, and structured follow-up—always decided with you.',
      },
    ],
    sections: [
      {
        title: 'You are not alone',
        body: 'Many people in Jamaica live with depression quietly. Virtual care can make the first step easier—private, scheduled around your life, and focused on practical support.',
      },
    ],
    related: [
      { label: 'Mental health overview', href: '/mental-health' },
      { label: 'Anxiety', href: '/anxiety' },
      { label: 'Suicide prevention', href: '/suicide-prevention' },
    ],
  },
  anxiety: {
    path: '/anxiety',
    navLabel: 'Anxiety',
    h1: 'Anxiety Disorders & Support',
    image: '/images/Person_standing_in_blurred_street_63685194.webp',
    imageAlt: 'Still lake reflecting a soft sky, representing calm and relief from anxiety',
    lead:
      'Anxiety can show up as constant worry, panic, restlessness, muscle tension, or avoidance that shrinks your world. Serenitì by LuKaria offers virtual physician consultations to help you name what you are experiencing and plan steady, practical care.',
    schemaType: 'MedicalWebPage',
    schemaName: 'Anxiety care Jamaica',
    schemaDescription:
      'Personalized virtual support for anxiety in Jamaica at Serenitì by LuKaria.',
    cards: [
      {
        title: 'How anxiety can feel',
        body: 'Racing thoughts, irritability, sleep trouble, heart racing, shortness of breath, dread about the future, or fear that interferes with work, school, or relationships.',
      },
      {
        title: 'Types people ask about',
        body: 'Generalized anxiety, panic attacks, social anxiety, and health-related worry are common topics. Your clinician will help sort symptoms rather than label you from a webpage.',
      },
      {
        title: 'What helps',
        body: 'Skills-based strategies, therapy partnerships, and—when clinically appropriate—medication, plus follow-up so progress is monitored safely.',
      },
    ],
    sections: [
      {
        title: 'Taking the edge off starts with being heard',
        body: 'You do not have to “tough it out.” A calm, structured virtual visit can be the beginning of feeling more in control again.',
      },
    ],
    related: [
      { label: 'Mental health overview', href: '/mental-health' },
      { label: 'Depression', href: '/depression' },
      { label: 'Bipolar disorder', href: '/bipolar-disorder' },
    ],
  },
  bipolar: {
    path: '/bipolar-disorder',
    navLabel: 'Bipolar disorder',
    h1: 'Bipolar Disorder Education & Care',
    image: '/images/mh-topic-bipolar.png',
    imageAlt: 'Balanced garden path in soft light and shadow, representing mood stability',
    lead:
      'Bipolar disorder involves shifts in mood, energy, and activity that can range from depressive lows to elevated or irritable highs. Understanding patterns early supports safer care. Serenitì by LuKaria offers virtual physician consultations and education for adults in Jamaica.',
    schemaType: 'MedicalWebPage',
    schemaName: 'Bipolar disorder care Jamaica',
    schemaDescription:
      'Education and personalized virtual care for bipolar disorder in Jamaica at Serenitì by LuKaria.',
    cards: [
      {
        title: 'What to watch for',
        body: 'Periods of unusually high energy, reduced need for sleep, racing speech or thoughts, impulsivity, or deep depressive episodes that disrupt life.',
      },
      {
        title: 'Why medical guidance matters',
        body: 'Mood patterns can be complex. Accurate history-taking, medical review, and coordinated follow-up help reduce risk and support stability over time.',
      },
      {
        title: 'Ongoing support',
        body: 'Care often involves monitoring, education for you and loved ones, therapy partnerships, and medication plans when appropriate—adjusted carefully over time.',
      },
    ],
    sections: [
      {
        title: 'Stability is a process',
        body: 'There is no shame in needing structured support. Virtual follow-up can help you stay connected to care between life’s busy seasons.',
      },
    ],
    related: [
      { label: 'Mental health overview', href: '/mental-health' },
      { label: 'Depression', href: '/depression' },
      { label: 'Schizophrenia', href: '/schizophrenia' },
    ],
  },
  schizophrenia: {
    path: '/schizophrenia',
    navLabel: 'Schizophrenia',
    h1: 'Schizophrenia: Understanding & Support',
    image: '/images/mh-topic-schizophrenia.png',
    imageAlt: 'Quiet sunlit desk with a plant, suggesting clarity, dignity, and support',
    lead:
      'Schizophrenia is a serious mental health condition that can affect thinking, perception, and daily functioning. Early engagement with clinical care improves outcomes. Serenitì by LuKaria provides educational guidance and virtual physician consultations for adults seeking clarity and next steps in Jamaica.',
    schemaType: 'MedicalWebPage',
    schemaName: 'Schizophrenia support Jamaica',
    schemaDescription:
      'Education and personalized virtual consultations related to schizophrenia in Jamaica at Serenitì by LuKaria.',
    cards: [
      {
        title: 'Symptoms people may notice',
        body: 'Changes in how someone perceives reality, disorganized thinking, withdrawal, reduced motivation, or difficulty with work and relationships. Only a qualified clinician can assess.',
      },
      {
        title: 'Family & caregivers',
        body: 'Loved ones often seek answers first. We can help you understand questions to ask, when to seek urgent care, and how coordinated support can look.',
      },
      {
        title: 'Long-term recovery focus',
        body: 'Supportive care plans may include medication management partnerships, therapy, social supports, and regular clinical follow-up.',
      },
    ],
    sections: [
      {
        title: 'Dignity in care',
        body: 'People living with schizophrenia deserve respect, clear information, and continuous support—not stigma. Our consultations emphasize safety, collaboration, and realistic goals.',
      },
    ],
    related: [
      { label: 'Mental health overview', href: '/mental-health' },
      { label: 'Bipolar disorder', href: '/bipolar-disorder' },
      { label: 'Suicide prevention', href: '/suicide-prevention' },
    ],
  },
  suicidePrevention: {
    path: '/suicide-prevention',
    navLabel: 'Suicide prevention',
    h1: 'Suicide Prevention & Crisis Resources',
    image: '/images/mh-topic-suicide-prevention.png',
    imageAlt: 'Hopeful sunrise over calm water, representing safety and new beginnings',
    lead:
      'If you are in immediate danger, call local emergency services now. This page shares compassionate information and resources. Serenitì by LuKaria can also offer non-emergency virtual consultations for adults seeking support with hopelessness, suicidal thoughts, or supporting a loved one—outside of acute crisis.',
    schemaType: 'MedicalWebPage',
    schemaName: 'Suicide prevention resources Jamaica',
    schemaDescription:
      'Suicide prevention information, crisis guidance, and pathways to personalized support in Jamaica at Serenitì by LuKaria.',
    crisisBanner: true,
    cards: [
      {
        title: 'If you are in crisis',
        body: 'Contact local emergency services immediately (in Jamaica, dial 119 for police or 110 for ambulance) or go to the nearest emergency department. You can also ask a trusted person to stay with you while you get help.',
      },
      {
        title: 'Warning signs',
        body: 'Talking about wanting to die, feeling trapped or like a burden, withdrawing, giving away belongings, increased substance use, or sudden calm after deep despair—take these seriously.',
      },
      {
        title: 'How Serenitì can help (non-emergency)',
        body: 'For non-urgent concerns, book a virtual consultation to discuss mood, safety planning ideas with a clinician, and coordinated next steps. We are not an emergency hotline.',
      },
    ],
    sections: [
      {
        title: 'Supporting someone else',
        body: 'Listen without judgment, ask directly about safety if you are worried, remove access to means when possible, and help them reach emergency or professional care. You do not have to do this alone.',
      },
    ],
    resources: {
      title: 'Resources',
      paragraphs: [
        'Mental Health and Suicide Prevention Helpline: Call 888-NEW-LIFE (888-639-5433) for 24/7 free and confidential phone support, active listening, and crisis counseling provided by the Ministry of Health and Wellness.',
      ],
      links: [
        {
          label: 'Resources',
          href: 'https://findahelpline.com/countries/jm',
        },
      ],
    },
    related: [
      { label: 'Mental health overview', href: '/mental-health' },
      { label: 'Depression', href: '/depression' },
      { label: 'Anxiety', href: '/anxiety' },
    ],
  },
};

export const MENTAL_HEALTH_NAV_SUBMENU = [
  { label: 'Depression', href: '/depression' },
  { label: 'Anxiety', href: '/anxiety' },
  { label: 'Bipolar disorder', href: '/bipolar-disorder' },
  { label: 'Schizophrenia', href: '/schizophrenia' },
  { label: 'Suicide prevention', href: '/suicide-prevention' },
];
