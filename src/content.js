/**
 * =====================================================================
 *  A LITTLE UNIVERSE MADE JUST FOR YOU — SINGLE SOURCE OF TRUTH
 * =====================================================================
 *  Har text, naam, timing, music path, photo path, WhatsApp number
 *  aur feature switch yahan rakha gaya hai.
 *
 *  Tip: Agar koi optional cheez khali chhor dein ("" ya []),
 *  to website usay gracefully chhupa degi.
 */

export const CONTENT = {
  // === PERSONALISATION ===
  appTitle: 'A Little Universe Made Just For You',
  herNickname: 'Hafsa',
  myName: 'Talha',
  targetYear: 2027,

  // === CONTACT & SHARING ===
  // International format WITHOUT "+" or spaces, e.g. "923001234567".
  // Leave empty ("") to hide the WhatsApp send button gracefully.
  whatsappNumber: '',
  whatsappWishPrefix: 'My New Year 2027 wish for us ✨:\n',

  // Optional photo memories (real photos wired into /public/photos/).
  photos: [
    { src: '/photos/couple-together.jpg', caption: 'Meri duniya ki sabse khoobsurat tasveer.' },
    { src: '/photos/couple-hand.jpg', caption: 'Aur yeh haath… hamesha isi tarah thaam kar rakhna hai.' },
  ],

  // === MEDIA PATHS ===
  media: {
    musicPath: '/music/theme.mp3',
    secondSceneMusicPath: '/music/second_scene.mp3',
    holdSoundPath: '/music/press_and_hold.wav',
    afterFirstSceneSoundPath: '/music/after_first_scene.wav',
    jarBreaksSoundPath: '/music/jar_breaks.wav',
    starBlastSoundPath: '/music/star_blast_sound.mp3',
    fireworkSoundPath: '/music/firework.mp3',
    writingSoundPath: '/music/writing_sound.mp3',
    backgroundPhoto: '/photos/bg-holding-hands.jpg',
    musicVolume: 0.42,
    secondSceneVolume: 0.58,
    fireworkVolume: 0.62,
    writingVolume: 1.0,
    letterMusicVolume: 0.13,
  },

  // === FEATURE SWITCHES ===
  features: {
    // Off by default. Set to true to lock until 1 Jan 2027 00:00 Asia/Karachi.
    // You can always preview while locked using ?preview=1 in the URL.
    lockUntilNewYear: false,
    unlockIsoDate: '2027-01-01T00:00:00+05:00',
    timezoneLabel: 'Pakistan Time (PKT)',
    enableHiddenStars: true,
    enableWakeLock: true,
    enableResumeLastScene: true,
    enableSubtleSfx: true,
    enableAutoAdvance: true,
    showNavigationChrome: false,
    hintDelaySeconds: 8,
  },

  // === SCENE TIMINGS (target seconds, total ~6 min) ===
  timings: {
    opening: 30,
    universe: 50,
    letter: 60,
    promises: 55,
    ourPhotos: 16,
    futureMoments: 55,
    notesJar: 30,
    fireworks: 45,
    finalLetter: 55,
  },

  // === SCENE METADATA (used for constellation progress & scene picker) ===
  scenes: [
    { id: 'opening', key: 'opening', title: 'The Magical Universe', short: 'Universe' },
    { id: 'universe', key: 'universe', title: 'The Universe of Love', short: 'Love' },
    { id: 'letter', key: 'letter', title: 'A Letter From My Heart', short: 'Letter' },
    { id: 'promises', key: 'promises', title: 'Our Little Promises', short: 'Promises' },
    { id: 'ourPhotos', key: 'ourPhotos', title: 'Hum Dono', short: 'Us' },
    { id: 'futureMoments', key: 'futureMoments', title: 'The Memory of Tomorrow', short: 'Tomorrow' },
    { id: 'notesJar', key: 'notesJar', title: 'A Jar of Little Notes', short: 'Notes' },
    { id: 'fireworks', key: 'fireworks', title: 'New Year Celebration', short: '2027' },
    { id: 'finalLetter', key: 'finalLetter', title: 'The Final Letter', short: 'Forever' },
  ],

  // === DEDICATED PHOTO SCENE (uses the other 2 real photos) ===
  ourPhotos: {
    heading: 'Hum Dono',
    slides: [
      {
        src: '/photos/couple-together.jpg',
        eyebrow: 'Always Us',
        caption: 'Meri duniya ki sabse khoobsurat tasveer.',
      },
      {
        src: '/photos/couple-hand.jpg',
        eyebrow: 'Forever',
        caption: 'Aur yeh haath… hamesha isi tarah thaam kar rakhna hai.',
      },
    ],
  },

  // === LOCK SCREEN COPY (used only when features.lockUntilNewYear = true) ===
  lockScreen: {
    eyebrow: 'A little secret waiting for midnight',
    heading: 'Something special opens with 2027',
    subtitle: 'Just a little more patience, meri jaan...',
    footer: '1 January 2027 • 12:00 AM',
  },

  // === LOADING SCREEN COPY ===
  loading: {
    caption: 'Gathering stardust just for you...',
    readyTitle: 'Maine tumhare liye ek chhota sa universe banaya hai...',
    readySubtitle: "Are you ready to see what's inside, meri jaan?",
    readyButton: 'Yes, take me inside ✨',
  },

  // === SCENE 1: THE MAGICAL UNIVERSE ===
  scene1: {
    line1: "Somewhere in this universe, there's someone who makes my world beautiful...",
    line2: 'And this little universe is made just for you.',
    musicOnLabel: 'Turn On Music',
    musicOffLabel: 'Continue quietly',
    enterButton: 'Enter My Little Universe ❤️',
    hint: 'Choose sound, then tap to step inside ✨',
  },

  // === SCENE 2: THE UNIVERSE OF LOVE ===
  scene2: {
    messages: [
      'You make ordinary moments feel extraordinary.',
      'Your smile is my favourite notification.',
      "If I could choose again, I'd still choose you.",
    ],
    interactionHint: 'Touch the heart to make the stardust dance',
  },

  // === SCENE 3: A LETTER FROM MY HEART ===
  scene3: {
    envelopePrompt: 'Tap the wax seal to open',
    hint: 'Tap gently to break the seal & read',
    scrollHint: 'Tap to finish typing or keep reading',
    continueLabel: 'Follow the petals',
    letter: `Assalamualaikum, meri jaan ❤️

Pata hai, main shayad har waqt apni feelings ko words mein explain nahi kar pata, lekin tum meri life ka woh beautiful hissa ho jiske aane se har cheez aur special lagne lagi hai.

Tumhari smile, tumhari baatein aur tumhara hona... mere liye bohat matter karta hai.

Aur aaj main chahta hoon ke naye saal ki shuruaat tumhare chehre par ek pyari si smile ke saath ho.`,
  },

  // === SCENE 4: OUR LITTLE PROMISES ===
  scene4: {
    heading: 'Our Little Promises',
    hint: 'Tap to bloom the next promise',
    continueLabel: 'Follow the river of light',
    promises: [
      'I promise to respect you.',
      'I promise to listen to you.',
      'I promise to support your dreams.',
      'I promise to make you laugh even on difficult days.',
      'I promise to keep choosing you.',
      "I promise that we'll keep growing together.",
    ],
  },

  // === SCENE 5: THE MEMORY OF TOMORROW ===
  scene5: {
    heading: 'The Memory of Tomorrow',
    badge: 'Moments yet to come',
    hint: 'Swipe or tap to glide to the next dream',
    continueLabel: 'See what I kept for you',
    endingLine: "We haven't lived all these moments yet... but I can't wait to create them with you.",
    moments: [
      {
        id: 'stars',
        image: '/moments/1-stars.jpg',
        title: 'Walking together under the stars',
        caption: 'Quiet roads, endless skies, and nowhere else to rush.',
      },
      {
        id: 'rain',
        image: '/moments/2-rain.jpg',
        title: 'Watching the rain',
        caption: 'Cool breeze, soft raindrops, and calm silence together.',
      },
      {
        id: 'tea',
        image: '/moments/3-tea.jpg',
        title: 'Drinking tea on a peaceful evening',
        caption: 'Two warm cups as the sky melts into rose and gold.',
      },
      {
        id: 'laughter',
        image: '/moments/4-laughter.jpg',
        title: 'Laughing over silly things',
        caption: 'The kind of small laughter that echoes long after.',
      },
      {
        id: 'travel',
        image: '/moments/5-travel.jpg',
        title: 'Travelling to new places',
        caption: 'New horizons, unfamiliar streets, and the same favourite company.',
      },
      {
        id: 'newyears',
        image: '/moments/6-newyears.jpg',
        title: 'Celebrating countless New Years',
        caption: 'Watching every new sky light up beside you.',
      },
    ],
  },

  // === SCENE 6: A JAR OF LITTLE NOTES ===
  scene6: {
    heading: 'A Jar of Little Notes',
    subtitle: 'Folded stars, each holding a little thought',
    hint: 'Tap the glass jar to release a star note',
    minNotesToContinue: 5,
    continueLabel: 'Count down to 2027',
    secretUnlockedLabel: 'Secret Star Found',
    secretStarHint: 'Golden stars found',
    secretNote: 'Tumne mujhe dhoond liya... waise main to pehle se tumhara hoon.',
    notes: [
      'Tum muskurati raha karo, tum par bohat jachta hai.',
      'Meri har dua mein ab ek naam aur shamil hai.',
      'Thak jao to bata dena, main sunne ke liye hoon.',
      'Tumhari khushi meri favourite khabar hai.',
      'Chai do cup ho aur saamne tum, bas itna kaafi hai.',
      'Ladai bhi hui to team hum dono ki hi rahegi.',
      'Aane wale har saal mein mujhe tumhara saath chahiye.',
    ],
  },

  // === SCENE 7: THE GRAND NEW YEAR CELEBRATION ===
  scene7: {
    countdownStart: 3,
    yearLabel: '2027',
    heading: 'HAPPY NEW YEAR, MY FUTURE WIFE HAFSA ❤️',
    subheading: 'Another year, another 365 opportunities to love you even more.',
    hint: 'Tap anywhere in the sky to launch fireworks ✨',
    continueLabel: 'One last letter for you',
  },

  // === SCENE 8: THE FINAL LETTER ===
  scene8: {
    letter: `Before this little journey ends, I just want you to know one thing...

I don't know exactly what every tomorrow will look like, but I know that I want to face those tomorrows with you.

May this year bring you happiness, success, peace and countless reasons to smile.

And whenever life gets difficult, remember that you have someone who genuinely wants to see you happy.

Thank you for being you.

Happy New Year, meri jaan.

With all my love,
Your future husband ❤️`,
    signature: 'Talha',
    closingLine: 'To many more beautiful beginnings... ❤️',
    replayButton: 'Replay our universe',
    scenesButton: 'Choose a scene',
    tapHint: 'Tap the letter to finish typing',
  },
};

export const TOTAL_HIDDEN_STARS = 3;
