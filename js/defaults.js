/* ==========================================================================
   My Little Life OS — Default Categories, Palette & Optional Demo Content
   ========================================================================== */

window.LifeOS = window.LifeOS || {};

(function (LifeOS) {
  const CATEGORY_SWATCHES = [
    { id: 'lavender', label: 'Lavender', color: '#9180ab', bg: '#efebf6', text: '#5a4b73' },
    { id: 'mist', label: 'Mist Blue', color: '#7b96a8', bg: '#eaf0f4', text: '#445f70' },
    { id: 'sand', label: 'Warm Sand', color: '#c59b74', bg: '#f6ede4', text: '#7f5d3d' },
    { id: 'sage', label: 'Sage Green', color: '#7c9a84', bg: '#e8f0ea', text: '#4e6c56' },
    { id: 'rose', label: 'Muted Rose', color: '#c78b8b', bg: '#f7eaea', text: '#854f4f' }
  ];

  const DEFAULT_CATEGORIES = [
    {
      id: 'cat_career',
      name: 'Career & Technical Growth',
      swatch: 'lavender',
      activities: [
        'DSA practice (LeetCode / NeetCode 150)',
        'Java development',
        'Spring Boot',
        'Full-stack development',
        'AI and Agentic AI',
        'Internship and job applications',
        'Resume and LinkedIn improvements'
      ]
    },
    {
      id: 'cat_academic',
      name: 'Academic Growth',
      swatch: 'mist',
      activities: [
        'College subjects',
        'NPTEL',
        'Exam preparation',
        'Notes and revision'
      ]
    },
    {
      id: 'cat_personal',
      name: 'Personal Growth',
      swatch: 'sand',
      activities: [
        'Reading',
        'Learning something new',
        'Communication skills',
        'Personal projects and experiments'
      ]
    },
    {
      id: 'cat_health',
      name: 'Health & Wellness',
      swatch: 'sage',
      activities: [
        'Exercise',
        'Proper sleep',
        'Healthy eating',
        'Personal care'
      ]
    },
    {
      id: 'cat_fun',
      name: 'Fun & Relaxation',
      swatch: 'rose',
      activities: [
        'Movies and series',
        'Music',
        'Exploring new things',
        'Free time'
      ]
    }
  ];

  const DEFAULT_HABITS = [
    { id: 'hab_sleep', name: 'Restful 7–8h sleep', categoryId: 'cat_health', logs: {} },
    { id: 'hab_move', name: 'Move my body (walk or stretch)', categoryId: 'cat_health', logs: {} },
    { id: 'hab_dsa', name: '1 thoughtful DSA problem', categoryId: 'cat_career', logs: {} },
    { id: 'hab_read', name: 'Read 15 minutes for curiosity', categoryId: 'cat_personal', logs: {} }
  ];

  function createEmptyState() {
    const { todayKey, addDays } = LifeOS.Utils;
    const today = todayKey();
    return {
      version: 1,
      settings: {
        userName: '',
        lowEnergyMode: false,
        demoMode: false,
        relaxationDoneDates: {},
        customRelaxIdeas: [],
        relaxIndex: 0
      },
      categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
      tasks: [],
      leavePlan: {
        title: 'My College Break',
        startDate: today,
        endDate: addDays(today, 13),
        goals: [],
        freeDays: []
      },
      brainDump: [],
      memories: [],
      futureMe: [],
      habits: JSON.parse(JSON.stringify(DEFAULT_HABITS)),
      dsaLogs: [],
      learningLogs: []
    };
  }

  function buildDemoDataset() {
    const { todayKey, addDays, uid } = LifeOS.Utils;
    const today = todayKey();
    const state = createEmptyState();
    state.settings.demoMode = true;
    state.settings.userName = 'Friend';

    state.leavePlan = {
      title: 'Semester Break — Calm & Intentional',
      startDate: addDays(today, -2),
      endDate: addDays(today, 11),
      freeDays: [addDays(today, 3), addDays(today, 8)],
      goals: [
        {
          id: 'goal_dsa',
          title: 'Finish 20 NeetCode 150 problems calmly',
          categoryId: 'cat_career',
          targetCount: 20,
          currentCount: 7,
          done: false
        },
        {
          id: 'goal_spring',
          title: 'Build a clean Spring Boot REST API mini-project',
          categoryId: 'cat_career',
          targetCount: 4,
          currentCount: 2,
          done: false
        },
        {
          id: 'goal_nptel',
          title: 'Catch up on NPTEL Week 4 & 5 notes',
          categoryId: 'cat_academic',
          targetCount: 2,
          currentCount: 1,
          done: false
        },
        {
          id: 'goal_rest',
          title: 'Finish 1 cozy novel & watch 3 saved films',
          categoryId: 'cat_fun',
          targetCount: 4,
          currentCount: 1,
          done: false
        }
      ]
    };

    state.tasks = [
      {
        id: uid('t'),
        title: 'Solve 2 Sliding Window problems (NeetCode 150)',
        categoryId: 'cat_career',
        activity: 'DSA practice (LeetCode / NeetCode 150)',
        priority: 'high',
        plannedDate: today,
        startTime: '09:30',
        duration: 60,
        status: 'in_progress',
        isBig3: true,
        recurrence: 'daily',
        deadline: '',
        notes: 'Focus on understanding the invariant, not rushing the timer.',
        lowEnergyText: 'Read one sliding window solution and trace it on paper for 10 mins.',
        subtasks: [
          { id: uid('st'), title: 'Best Time to Buy and Sell Stock', done: true },
          { id: uid('st'), title: 'Longest Substring Without Repeating Characters', done: false }
        ],
        leaveGoalId: 'goal_dsa',
        order: 0,
        createdAt: addDays(today, -1),
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Design Spring Boot entity & repository layer',
        categoryId: 'cat_career',
        activity: 'Spring Boot',
        priority: 'high',
        plannedDate: today,
        startTime: '11:30',
        duration: 75,
        status: 'not_started',
        isBig3: true,
        recurrence: 'none',
        deadline: addDays(today, 4),
        notes: 'Keep package structure clean: controller, service, repository, dto.',
        lowEnergyText: 'Sketch the 3 table names and fields in a notebook.',
        subtasks: [
          { id: uid('st'), title: 'Define User & Project JPA entities', done: false },
          { id: uid('st'), title: 'Test H2 / Postgres connection', done: false }
        ],
        leaveGoalId: 'goal_spring',
        order: 1,
        createdAt: addDays(today, -1),
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Evening walk + stretch with favourite playlist',
        categoryId: 'cat_health',
        activity: 'Exercise',
        priority: 'medium',
        plannedDate: today,
        startTime: '17:30',
        duration: 35,
        status: 'not_started',
        isBig3: true,
        recurrence: 'daily',
        deadline: '',
        notes: 'No podcasts, just music and fresh air.',
        lowEnergyText: 'Step onto the balcony or walk around the block for 7 minutes.',
        subtasks: [],
        leaveGoalId: '',
        order: 2,
        createdAt: today,
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Polish LinkedIn headline & internship summary',
        categoryId: 'cat_career',
        activity: 'Resume and LinkedIn improvements',
        priority: 'medium',
        plannedDate: today,
        startTime: '15:00',
        duration: 40,
        status: 'completed',
        isBig3: false,
        recurrence: 'none',
        deadline: '',
        notes: 'Updated with Java, Spring Boot, and Agentic AI projects.',
        lowEnergyText: 'Read through my About section and tweak one sentence.',
        subtasks: [],
        leaveGoalId: '',
        order: 3,
        createdAt: addDays(today, -2),
        completedAt: today
      },
      {
        id: uid('t'),
        title: 'Watch 1 NPTEL lecture & write concise revision bullets',
        categoryId: 'cat_academic',
        activity: 'NPTEL',
        priority: 'medium',
        plannedDate: addDays(today, 1),
        startTime: '10:00',
        duration: 50,
        status: 'not_started',
        isBig3: true,
        recurrence: 'none',
        deadline: addDays(today, 5),
        notes: 'Keep notes to 1 page max.',
        lowEnergyText: 'Watch the first 12 minutes at 1.25x with tea.',
        subtasks: [],
        leaveGoalId: 'goal_nptel',
        order: 4,
        createdAt: today,
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Explore Agentic AI tool-calling patterns article',
        categoryId: 'cat_career',
        activity: 'AI and Agentic AI',
        priority: 'low',
        plannedDate: addDays(today, 1),
        startTime: '15:30',
        duration: 45,
        status: 'not_started',
        isBig3: false,
        recurrence: 'none',
        deadline: '',
        notes: 'Take light inspiration notes for a weekend experiment.',
        lowEnergyText: 'Skim the architecture diagram only.',
        subtasks: [],
        leaveGoalId: '',
        order: 5,
        createdAt: today,
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Cozy movie night — Studio Ghibli rewatch',
        categoryId: 'cat_fun',
        activity: 'Movies and series',
        priority: 'low',
        plannedDate: addDays(today, 2),
        startTime: '20:30',
        duration: 120,
        status: 'not_started',
        isBig3: false,
        recurrence: 'none',
        deadline: '',
        notes: 'Make popcorn, silence notifications.',
        lowEnergyText: 'Watch half tonight and save the rest for tomorrow.',
        subtasks: [],
        leaveGoalId: 'goal_rest',
        order: 6,
        createdAt: today,
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Organize semester notes folder on laptop',
        categoryId: 'cat_academic',
        activity: 'Notes and revision',
        priority: 'low',
        plannedDate: addDays(today, -2),
        startTime: '',
        duration: 25,
        status: 'not_started',
        isBig3: false,
        recurrence: 'none',
        deadline: '',
        notes: 'Leftover from earlier this week — no rush.',
        lowEnergyText: 'Create just 3 subject folders and drag the messy desktop PDFs in.',
        subtasks: [],
        leaveGoalId: '',
        order: 7,
        createdAt: addDays(today, -3),
        completedAt: ''
      },
      {
        id: uid('t'),
        title: 'Revise Java Streams & Optional patterns',
        categoryId: 'cat_career',
        activity: 'Java development',
        priority: 'medium',
        plannedDate: addDays(today, -1),
        startTime: '10:30',
        duration: 45,
        status: 'completed',
        isBig3: false,
        recurrence: 'none',
        deadline: '',
        notes: 'Practiced groupingBy and flatMap cleanly.',
        lowEnergyText: '',
        subtasks: [],
        leaveGoalId: '',
        order: 8,
        createdAt: addDays(today, -2),
        completedAt: addDays(today, -1)
      },
      {
        id: uid('t'),
        title: 'Read 20 pages of a non-tech book before bed',
        categoryId: 'cat_personal',
        activity: 'Reading',
        priority: 'low',
        plannedDate: addDays(today, -1),
        startTime: '22:00',
        duration: 30,
        status: 'completed',
        isBig3: false,
        recurrence: 'none',
        deadline: '',
        notes: 'Felt really peaceful away from screens.',
        lowEnergyText: 'Read 2 pages only.',
        subtasks: [],
        leaveGoalId: 'goal_rest',
        order: 9,
        createdAt: addDays(today, -2),
        completedAt: addDays(today, -1)
      }
    ];

    state.brainDump = [
      {
        id: uid('bd'),
        text: 'Try building a tiny personal CLI or web widget that summarizes my study notes using an agentic workflow',
        tag: 'Idea',
        createdAt: addDays(today, -1)
      },
      {
        id: uid('bd'),
        text: 'Shortlist 8 summer backend / full-stack internships to apply to next week',
        tag: 'Later',
        createdAt: today
      },
      {
        id: uid('bd'),
        text: 'Try that iced cinnamon coffee recipe on my free day',
        tag: 'Fun',
        createdAt: today
      }
    ];

    state.memories = [
      {
        id: uid('mem'),
        date: addDays(today, -1),
        vibe: 'Calm & steady',
        accomplished: 'Finished Java Streams revision and solved two clean array problems without peeking too early.',
        enjoyed: 'A long evening walk with lo-fi jazz and reading 20 pages before sleep.',
        learned: 'Taking a proper 15-minute break between coding sessions keeps my brain way fresher than pushing through.'
      }
    ];

    state.futureMe = [
      {
        id: uid('fm'),
        kind: 'letter',
        title: 'For the end of this college leave',
        body: 'Hey future me — remember that you wanted this break to feel both meaningful and restful. Be proud of the consistency you built, even on the slower days. You grew more than you think.',
        openDate: addDays(today, 11),
        createdAt: addDays(today, -2)
      },
      {
        id: uid('fm'),
        kind: 'reminder',
        title: 'Apply calmly, not frantically',
        body: 'Two tailored internship applications with genuine curiosity beat twenty rushed ones.',
        openDate: '',
        createdAt: today
      }
    ];

    state.dsaLogs = [
      { id: uid('dsa'), title: 'Two Sum', topic: 'Arrays & Hashing', platform: 'NeetCode 150', difficulty: 'Easy', date: addDays(today, -3) },
      { id: uid('dsa'), title: 'Group Anagrams', topic: 'Arrays & Hashing', platform: 'NeetCode 150', difficulty: 'Medium', date: addDays(today, -2) },
      { id: uid('dsa'), title: 'Top K Frequent Elements', topic: 'Arrays & Hashing', platform: 'LeetCode', difficulty: 'Medium', date: addDays(today, -2) },
      { id: uid('dsa'), title: 'Valid Palindrome', topic: 'Two Pointers', platform: 'NeetCode 150', difficulty: 'Easy', date: addDays(today, -1) },
      { id: uid('dsa'), title: 'Container With Most Water', topic: 'Two Pointers', platform: 'LeetCode', difficulty: 'Medium', date: addDays(today, -1) },
      { id: uid('dsa'), title: 'Best Time to Buy and Sell Stock', topic: 'Sliding Window', platform: 'NeetCode 150', difficulty: 'Easy', date: today }
    ];

    state.learningLogs = [
      { id: uid('ll'), topic: 'Spring Boot JPA & DTOs', minutes: 90, categoryId: 'cat_career', date: addDays(today, -2) },
      { id: uid('ll'), topic: 'NPTEL Week 4 Lecture', minutes: 60, categoryId: 'cat_academic', date: addDays(today, -1) }
    ];

    // Seed gentle habit dots for last 4 days
    state.habits[0].logs[addDays(today, -3)] = true;
    state.habits[0].logs[addDays(today, -2)] = true;
    state.habits[0].logs[addDays(today, -1)] = true;
    state.habits[1].logs[addDays(today, -2)] = true;
    state.habits[1].logs[addDays(today, -1)] = true;
    state.habits[2].logs[addDays(today, -2)] = true;
    state.habits[2].logs[addDays(today, -1)] = true;
    state.habits[2].logs[today] = true;
    state.habits[3].logs[addDays(today, -1)] = true;

    return state;
  }

  LifeOS.Defaults = {
    CATEGORY_SWATCHES,
    DEFAULT_CATEGORIES,
    DEFAULT_HABITS,
    createEmptyState,
    buildDemoDataset
  };
})(window.LifeOS);
