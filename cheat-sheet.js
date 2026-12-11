'use strict';

const cheatSheetPDF = 'CS3780_5780_Final_Cheatsheet.pdf';
const cheatSheetSections = [
  null,
  [1, 'left', 'Supervised learning & evaluation', {
    a:'Convention and empirical vs. population risk', b:'Bayes action and conditional losses',
    s:'Split and the data-leakage TRAP', d:'Diagnostics', c:'Counts'
  }],
  [1, 'left', 'Nearest neighbors', {
    d:'Distance', v:'Vote', g:'Geometry', l:'LOOCV', h:'High dimension', t:'TIP on limiting classification error'
  }],
  [1, 'left', 'Perceptron', {
    t:'Trace', m:'Mistake bound', x:'TRAP on separability'
  }],
  [1, 'left', 'SVM, margin & hinge', {
    g:'Geometry', o:'Objectives', s:'Slack', d:'Dual and scoring', t:'TRAP on C and training error'
  }],
  [1, 'middle', 'OLS, logistic & softmax', {
    o:'OLS', r:'Ridge', b:'Binary logistic', d:'Score derivative', m:'Multiclass', s:'TIP on stable exponentiation', l:'Loss slopes'
  }],
  [1, 'middle', 'MLE, MAP & regularizers', {
    e:'Estimates', n:'Noise vs. prior', l:'L1 scalar template and the factor-of-two TRAP'
  }],
  [1, 'middle', 'GD, SGD, momentum & Adam', {
    s:'Step', q:'Quadratic mode', g:'SGD (batch mean and covariance)', f:'Finite difference (under SGD)',
    h:'Heavy ball', a:'AdaGrad', m:'Adam'
  }],
  [1, 'middle', 'Probabilistic models & Naive Bayes', {
    p:'Posterior and normalization', a:'Bernoulli add-a (below the class score)', g:'Gaussian covariance and log odds (below the class score)',
    s:'Simple estimates (Bernoulli, Beta and Gaussian)', b:'Bayesian prediction', t:'TRAP on independence'
  }],
  [1, 'right', 'Kernel methods', {
    g:'Gram test', d:'Disprove', c:'Closure', p:'Polynomial', r:'RBF', s:'Representer', t:'TIP on kernel perceptron'
  }],
  [1, 'right', 'Bias, variance & scaling', {
    f:'Fixed x and the three-term decomposition', a:'Average B models', p:'Power law and the exponent formula',
    c:'Compute tradeoff', d:'Double descent'
  }],
  [1, 'right', 'Learning theory', {
    f:'Finite class and the ERM excess-risk bound', r:'Realizable', g:'Growth & VC', s:'Sauer bound', t:'TRAP on model selection and approximation error'
  }],
  [2, 'left', 'MLPs & representations', {
    f:'Forward', a:'Activation', b:'Build a function', v:'Feature view', i:'Identity of a feature'
  }],
  [2, 'left', 'Backpropagation', {
    t:'Trace and the loss derivative', r:'Reuse', g:'TRAP on ReLU and max-pool gradients', d:'Deep nets', n:'TIP on numerical checks'
  }],
  [2, 'left', 'CNNs, pooling & shape', {
    c:'Cross-correlation and filter parameter count', s:'Output-size formula and pooling', m:'Manual pass',
    r:'Receptive field', w:'Weight sharing'
  }],
  [2, 'left', 'Autoencoders & diffusion', {
    a:'AE', d:'DAE', f:'Diffusion idea'
  }],
  [2, 'middle', 'Decision trees & CART', {
    i:'Impurity, weighted gain and leaf predictions', d:'Depth and geometry', x:'TIP on XOR and the Practice 1 correction',
    t:'TRAP on unequal child sizes and zero gain'
  }],
  [2, 'middle', 'Bagging & random forests', {
    b:'Bootstrap and OOB', m:'Mechanism', v:'Variance calculation', t:'TRAP on sampling without replacement'
  }],
  [2, 'middle', 'AdaBoost, gradient boosting & XGB', {
    r:'Round t (error, vote and weight update)', e:'Exponent proof cue', t:'TIP on the updated weight mass',
    n:'Edge (including sensitivity to repeated label errors)', g:'Gradient boosting and the XGB leaf/split formulas'
  }],
  [2, 'middle', 'Mixtures & EM', {
    g:'GMM sampling', e:'EM E-step', m:'M-step', t:'TRAP on normalization and the small-variance limit'
  }],
  [2, 'right', 'Clustering', {
    l:'Lloyd', v:'Variants', t:'TIP on midpoints and within-cluster SSE', h:'Hard vs. soft'
  }],
  [2, 'right', 'PCA, projection & reconstruction', {
    f:'Fit and the projection, reconstruction and explained-variance formulas', d:'Derive',
    o:'Orthogonal transforms', t:'TRAP on labels and centering'
  }],
  [2, 'right', 'Language models & attention', {
    l:'Likelihood (chain rule, NLL, perplexity and greedy decoding)',
    a:'Self-attention', p:'Positions and training', t:'TRAP on masking before softmax', s:'Sampling'
  }],
  [2, 'right', 'Language model watermarking', {
    h:'Hash-based and the toy binomial null', f:'Distortion-free', d:'Detection', t:'TIP with worked examples'
  }]
];

// Rows follow question order. A space separates references, | separates questions.
const chapterCheatSheet = {
  intro: '1a|1c|1s|1a|1c|1s 1d',
  knn: '2d 2v|2g|2h|2d|2d 2v|2h 2d',
  basics: '1a 1s|1b|1s|1s|1b|1b 8p',
  perceptron: '3t 1a|3m|3x 16x|3t|3t|3t',
  svm: '4g 4s|4o 4g|4o 4s 3x|4s|4s 4o|4g 4o',
  linear: '5m|6n 5o|5b 5l|5d 5o|5o|5m',
  reg: '5r 6n|6l|6n 2d|6l|5r 6l|1a 5o',
  gd: '7q|7g|7q 7s|7s|7g 7s|7g 7q',
  momentum: '7q|7h 7s|7m|7h 7q|7a|7m',
  kernels: '9p 9d|9d 9g|9r 4d|9p|9c 9g|9c',
  selection: '1s|1d 10f|1s 11t|1d 5r|1a|1s',
  mlp: '12f 12a|12b 12a|12a|12a|12b 12v|12b',
  backprop: '13r 13g|13r 13t|13d|13d|13r 13t|13d 12a',
  cnn: '14m 14s|14c 14s|14r|14w|14c 14s|14c 14w',
  bv: '10f|1b|10f|10f|10f|10f 10a|10f',
  scaling: '10p|10c|10d|10p|10p|10c 1s|10p 1s',
  theory: '11f|11r|11f 11t|11f 11t|11g|11f 11t|11g',
  trees: '16i|16x 16i 16t|16d|16x|16x 16i|16i|16d|16i',
  bagging: '17v 10a|17b|17m 17v|17v 10a|17v 10a|17b 17t|17m',
  boost: '18r 18t|18e|18g|18e|18r 18t|18r 18g|18n 16d',
  prob: '8p|8s 6e|8g|8p|8p|8s 6e',
  cluster: '20l 20t|20v 20t|19e 19m|20l|19g|20l|19g 20h|19m',
  pca: '21f 21d|21d|21o|21d|21f|21f 21d|21f 21t',
  ae: '15a 21d|15d|12i 15a|15d|15a 21f|15a 12a|15a',
  lm: '22l|22a 22t|22a 22p|22a|5m 5s 22l|22p 22t|22p|22a 22t',
  gen: '22s 22l|23h 23t|1c 8p 23d|23f 23t|23f|23h 23d|23d|23h 22s',
  ethics: '1c|-|-|-|1c|-',
  projects: '2d|7g 7s|1s|1s|1a 12f 5m|2d'
};

const examCheatSheet = {
  'mock-1': [
    '3x 3m|20t 20l|1d 11t|9g 9d|5b 1a|17b 17t|21f|23h 23d|6n|7g|12a|2g|22a|8t|21t',
    '5b 5d|7g 5d|7g 5b',
    '4o 9p|9p 9g|4o 4s',
    '16i 16t|16i 16d 2g|17v 10a',
    '14c 14m|14m 13g 13r|14c 14w',
    '10f|10f|10a 10f',
    '21f 21d|21f 21t|23h 23d'
  ],
  'mock-2': [
    '8g|16x|1s 11t|7q|14w|18r|1b|20l|16d|13d|21o|4o 4s 3x|6e|12i 15a|22l',
    '1d 10f|1s|1s 11t',
    '9r|9r 2g|9d 9r',
    '18r 18t|18r|18n 12v',
    '20l 20t|20v 1b|19e 19t',
    '12b 12a|13r 13g|12i 15a',
    '22a 22p 22t|22l|8p 1c 23d'
  ],
  'mock-3': [
    '10f 10a|1b|11f 1d|21f|5r 6n|7g|17v 17m|20v|13g 13d|9r|22s 5m|22p 22t|15a 21d|20l 20t|1s',
    '3t|2d 2g 3t|3m',
    '8p 8a|8a 8p|8t 8p',
    '14s|14c 14w|14r',
    '11f|11f|11f',
    '10p|17v 10a|1d 5r 10a',
    '21f 21t|15a 12i|22l'
  ],
  'mock-4': [
    '11f 11t|21o 21f|1b 20v|12a|20l 20t|4d|20l 20t|14w 14c|17v 10a|6n 5r|8p 5b|18r|10f|17b|22l',
    '7q|7h 7q|7f 13n',
    '5m|5r 6l|6n',
    '16i 16x 16t|16x 16d|17b',
    '18r 18t|18g|18g',
    '21f 21d|21t 1b|21o 21t',
    '23h 23t|23h 17v|23f 23t'
  ],
  'mock-5': [
    '16d 16t|5b 5d|21t|5m|1a 1b|1b|9c|11f|1s|2g|6l|23d 8p 1c|5m|11t|21f 21d',
    '9p|9g 9p|9p 4d',
    '1c 1b|1b|1s 11f',
    '16i 16t|16i 18r|18n 17m',
    '13t 13r|13r|7s 12a 13g',
    '20l 20t|21f 21t 20l|19e 19t',
    '22a 22p|23h 22l|23h 23d 8p'
  ]
};

const cheatSheetNotes = {
  'intro:0': 'Section 1 is the supervised-learning reference. The unsupervised and reinforcement-learning definitions are explained below.',
  'intro:3': 'Section 1 shows the labeled-example convention. The timing of this particular target is worked out below.',
  'basics:5': 'The sheet gives posterior probabilities and cost-sensitive decisions. The prior-shift odds correction is derived below.',
  'reg:2': 'The prior section gives the L2 penalty. The effect of changing feature units is worked out below.',
  'gd:5': 'The sheet gives batch variance and the stability condition. The decaying learning-rate discussion is below.',
  'selection:4': 'The sheet defines empirical risk. The unequal-fold weighting example is worked out below.',
  'trees:7': 'The leaf prediction rule is on the sheet. Use it to compare the collapsed and uncollapsed leaves below.',
  'bagging:4': 'The sheet expands the equal-weight variance. The solution applies the same covariance identity with unequal weights.',
  'bagging:6': 'The sheet explains feature subsampling. The discussion of correlated features and feature importance is below.',
  'cluster:5': 'The sheet states Lloyd’s steps for nonempty groups. The empty-cluster case is handled below.',
  'ethics:0': 'The sheet gives the rate formulas under Counts. The two fairness definitions are explained below.',
  'ethics:4': 'The sheet gives recall (TPR) and FPR. The group comparison and equalized-odds criterion are explained below.',
  'projects:0': 'The sheet gives Euclidean distance. The matrix identity and numerical guard are derived below.',
  'projects:5': 'The sheet gives Euclidean distance. The floating-point cancellation and debugging steps are explained below.',
  'mock-4:0:9': 'The sheet gives regularization objectives. The comparison of global optima at two penalty strengths is derived below.',
  'mock-4:6:1': 'The watermark section flags dependence. Use the covariance calculation in §17 for the block variance derived below.'
};

function lookupCheatSheet(key) {
  const [topic, sectionOrQuestion, examQuestion] = key.split(':');
  const row = examQuestion === undefined ? chapterCheatSheet[topic] : examCheatSheet[topic]?.[Number(sectionOrQuestion)];
  const refs = row?.split('|')[Number(examQuestion ?? sectionOrQuestion)];
  const grouped = new Map();
  if (refs && refs !== '-') {
    for (const code of refs.split(' ')) {
      const section = Number(code.slice(0, -1));
      const [page,column,title,anchors] = cheatSheetSections[section];
      if (!grouped.has(section)) grouped.set(section,{section,page,column,title,points:[]});
      grouped.get(section).points.push(anchors[code.at(-1)]);
    }
  }
  return [...grouped.values()];
}
