(function () {
  'use strict';

  var STATES = {
    IDLE: 'idle',
    CHOOSING: 'choosing',
    ROLLING: 'rolling',
    RESULT: 'result',
    FINISHED: 'finished'
  };

  var CAREERS = {
    stay: [
      '社区咖啡店主',
      '小学美术老师',
      '老街书店老板',
      '社区医院护士',
      '家乡公务员',
      '本地电台主持人',
      '家族餐馆接班人',
      '县城摄影师',
      '社区社工',
      '老家汽修店老板'
    ],
    leave: [
      '北漂互联网产品经理',
      '上海投行分析师',
      '深圳硬件工程师',
      '杭州电商操盘手',
      '广州外贸业务员',
      '成都独立设计师',
      '北京话剧演员',
      '上海广告创意总监',
      '深圳创业公司CTO',
      '杭州自媒体博主'
    ],
    gamble: [
      '街头魔术师',
      '游轮驻唱歌手',
      '荒野求生向导',
      '古董鉴定师',
      '职业扑克选手',
      '环球旅行博主',
      '深海潜水教练',
      '天文馆讲解员',
      '自由撰稿人',
      '动物园饲养员'
    ]
  };

  var CITIES = {
    stay: [
      '老家县城',
      '成长的小镇',
      '熟悉的省会',
      '出生的城市',
      '家门口的小城',
      '念大学的城市',
      '父母住的地方',
      '从小到大的城市'
    ],
    leave: [
      '北京',
      '上海',
      '深圳',
      '杭州',
      '广州',
      '成都',
      '南京',
      '武汉',
      '西安',
      '苏州'
    ],
    gamble: [
      '大理',
      '拉萨',
      '三亚',
      '漠河',
      '伊犁',
      '西双版纳',
      '澎湖列岛',
      '敦煌',
      '丽江',
      '稻城亚丁'
    ]
  };

  var VERDICTS = {
    stay: [
      '安稳是真，遗憾也是真',
      '守着一方水土，心也安定',
      '熟悉的城，藏着未说的梦',
      '烟火气里，日子慢慢发酵',
      '故人常在，岁月静好',
      '平淡生活，也有微光',
      '守着老地方，等风也等你',
      '小城故事，结局都很温暖'
    ],
    leave: [
      '远方有诗，也有未归的人',
      '闯过才知道，家在身后',
      '霓虹灯下，梦在发芽',
      '大城市容不下肉身，也放不下灵魂',
      '每一步，都算数',
      '漂泊不是流浪，是选择',
      '他乡成故乡，故乡成远方',
      '闯出来的，都是自己的江山'
    ],
    gamble: [
      '人生是场豪赌，愿你押对了注',
      '越疯狂的选择，越精彩的人生',
      '命运偏爱勇敢的人',
      '赌一把，输赢都是故事',
      '人生没有标准答案',
      '浪迹天涯，心自有归处',
      '所有冒险，都有意义',
      '命运给的牌，好坏都要打完'
    ]
  };

  var FALLBACK_VERDICT = '命运的骰子，每一面都有意义';

  var CHOICE_LABELS = {
    stay: '留下',
    leave: '离开',
    gamble: '赌一把'
  };

  var STORAGE_KEY = 'destiny_dice_data';
  var DAILY_LIMIT = 3;
  var LOAD_TIMEOUT = 5000;

  function getTodayKey() {
    var now = new Date();
    return now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
  }

  function loadGameData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (data.date !== getTodayKey()) {
        return null;
      }
      return data;
    } catch (e) {
      return null;
    }
  }

  function saveGameData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function getRemainingPlays() {
    var data = loadGameData();
    if (!data) return DAILY_LIMIT;
    return Math.max(0, DAILY_LIMIT - data.rounds.length);
  }

  function randomPick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateResult(choice) {
    return new Promise(function (resolve, reject) {
      var timeoutId = setTimeout(function () {
        reject(new Error('timeout'));
      }, LOAD_TIMEOUT);

      setTimeout(function () {
        clearTimeout(timeoutId);
        resolve({
          career: randomPick(CAREERS[choice]),
          city: randomPick(CITIES[choice]),
          verdict: randomPick(VERDICTS[choice]),
          choice: choice
        });
      }, 300 + Math.random() * 800);
    });
  }

  function generateFallbackResult(choice) {
    return {
      career: randomPick(CAREERS[choice]),
      city: randomPick(CITIES[choice]),
      verdict: FALLBACK_VERDICT,
      choice: choice
    };
  }

  var DestinyDice = function () {
    this.state = STATES.IDLE;
    this.currentChoice = null;
    this.currentResult = null;
    this.roundNum = 0;
    this.accumulatedChoices = [];
    this.hasRetried = false;
    this.resultTimeoutId = null;

    this.dice = null;
    this.elements = {};

    this.init();
  };

  DestinyDice.prototype.init = function () {
    this._cacheElements();
    this._initDice();
    this._bindEvents();
    this._loadProgress();
    this._renderCount();
    this._renderState();
  };

  DestinyDice.prototype._cacheElements = function () {
    this.elements = {
      choicesWrapper: document.getElementById('choicesWrapper'),
      choiceBtns: document.querySelectorAll('.choice-btn'),
      diceCanvas: document.getElementById('diceCanvas'),
      diceHint: document.getElementById('diceHint'),
      resultSection: document.getElementById('resultSection'),
      resultBadge: document.getElementById('resultBadge'),
      roundNum: document.getElementById('roundNum'),
      resultCareer: document.getElementById('resultCareer'),
      resultCity: document.getElementById('resultCity'),
      resultVerdict: document.getElementById('resultVerdict'),
      copyBtn: document.getElementById('copyBtn'),
      nextBtn: document.getElementById('nextBtn'),
      nextBtnText: document.getElementById('nextBtnText'),
      copyTip: document.getElementById('copyTip'),
      remainingCount: document.getElementById('remainingCount'),
      accumulatedTags: document.getElementById('accumulatedTags'),
      tagsList: document.getElementById('tagsList'),
      fullEntry: document.getElementById('fullEntry'),
      entryTagCount: document.getElementById('entryTagCount'),
      gotoFullBtn: document.getElementById('gotoFullBtn'),
      errorToast: document.getElementById('errorToast'),
      toastText: document.getElementById('toastText'),
      retryBtn: document.getElementById('retryBtn')
    };
  };

  DestinyDice.prototype._initDice = function () {
    this.dice = new DiceGame('diceCanvas', {
      size: 110
    });
    this.dice.setFace(1);
  };

  DestinyDice.prototype._bindEvents = function () {
    var self = this;

    this.elements.choiceBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var choice = btn.getAttribute('data-choice');
        self._handleChoice(choice);
      });
    });

    this.elements.copyBtn.addEventListener('click', function () {
      self._copyResult();
    });

    this.elements.nextBtn.addEventListener('click', function () {
      self._handleNext();
    });

    this.elements.retryBtn.addEventListener('click', function () {
      self._handleRetry();
    });

    this.elements.gotoFullBtn.addEventListener('click', function () {
      self._handleGotoFull();
    });
  };

  DestinyDice.prototype._loadProgress = function () {
    var data = loadGameData();
    if (data && data.rounds) {
      this.roundNum = data.rounds.length;
      this.accumulatedChoices = data.rounds.map(function (r) { return r.choice; });
      if (this.roundNum >= DAILY_LIMIT) {
        this.state = STATES.FINISHED;
      }
    }
  };

  DestinyDice.prototype._saveRound = function (result) {
    var data = loadGameData() || { date: getTodayKey(), rounds: [] };
    data.date = getTodayKey();
    data.rounds.push({
      choice: result.choice,
      career: result.career,
      city: result.city,
      verdict: result.verdict,
      timestamp: Date.now()
    });
    saveGameData(data);
  };

  DestinyDice.prototype._renderCount = function () {
    var remaining = getRemainingPlays();
    this.elements.remainingCount.textContent = remaining;
  };

  DestinyDice.prototype._renderState = function () {
    switch (this.state) {
      case STATES.IDLE:
      case STATES.CHOOSING:
        this._showChoices();
        this._hideResult();
        this._hideFullEntry();
        this.elements.diceHint.textContent = '选择一个方向，掷出你的命运';
        this._renderTags();
        break;
      case STATES.ROLLING:
        this._disableChoices();
        this._hideResult();
        this.elements.diceHint.textContent = '命运的骰子，正在转动……';
        break;
      case STATES.RESULT:
        this._showResult();
        this._hideErrorToast();
        this.elements.diceHint.textContent = '这就是你的平行人生……';
        this._renderTags();
        break;
      case STATES.FINISHED:
        this._hideChoices();
        this._hideResult();
        this._showFullEntry();
        this.elements.diceHint.textContent = '免费次数已用完，明天再来';
        this._renderTags();
        break;
    }
  };

  DestinyDice.prototype._showChoices = function () {
    this.elements.choicesWrapper.style.display = 'flex';
    this.elements.choiceBtns.forEach(function (btn) {
      btn.disabled = false;
      btn.classList.remove('selected');
    });
  };

  DestinyDice.prototype._hideChoices = function () {
    this.elements.choicesWrapper.style.display = 'none';
  };

  DestinyDice.prototype._disableChoices = function () {
    this.elements.choiceBtns.forEach(function (btn) {
      btn.disabled = true;
    });
  };

  DestinyDice.prototype._showResult = function () {
    this.elements.resultSection.classList.remove('hidden');
  };

  DestinyDice.prototype._hideResult = function () {
    this.elements.resultSection.classList.add('hidden');
  };

  DestinyDice.prototype._showFullEntry = function () {
    this.elements.fullEntry.classList.remove('hidden');
    this.elements.entryTagCount.textContent = this.accumulatedChoices.length;
  };

  DestinyDice.prototype._hideFullEntry = function () {
    this.elements.fullEntry.classList.add('hidden');
  };

  DestinyDice.prototype._showErrorToast = function (message) {
    this.elements.toastText.textContent = message || '加载超时，试试重掷';
    this.elements.errorToast.classList.remove('hidden');
  };

  DestinyDice.prototype._hideErrorToast = function () {
    this.elements.errorToast.classList.add('hidden');
  };

  DestinyDice.prototype._renderTags = function () {
    if (this.accumulatedChoices.length === 0) {
      this.elements.accumulatedTags.classList.add('hidden');
      return;
    }

    this.elements.accumulatedTags.classList.remove('hidden');
    this.elements.tagsList.innerHTML = '';

    this.accumulatedChoices.forEach(function (choice, index) {
      var tag = document.createElement('span');
      tag.className = 'tag-chip';
      tag.textContent = '第' + (index + 1) + '局 · ' + CHOICE_LABELS[choice];
      tag.style.animationDelay = (index * 0.1) + 's';
      this.elements.tagsList.appendChild(tag);
    }.bind(this));
  };

  DestinyDice.prototype._handleChoice = function (choice) {
    if (this.state === STATES.ROLLING) return;
    if (getRemainingPlays() <= 0) {
      this.state = STATES.FINISHED;
      this._renderState();
      return;
    }

    this.currentChoice = choice;
    this.hasRetried = false;

    this.elements.choiceBtns.forEach(function (btn) {
      btn.disabled = true;
      if (btn.getAttribute('data-choice') === choice) {
        btn.classList.add('selected');
      }
    });

    this._startRoll();
  };

  DestinyDice.prototype._startRoll = function () {
    var self = this;
    this.state = STATES.ROLLING;
    this._hideErrorToast();
    this._renderState();

    var finalFace = Math.floor(Math.random() * 6) + 1;

    var resultPromise = generateResult(this.currentChoice);
    var resultResolved = false;
    var pendingResult = null;
    var pendingError = null;

    resultPromise.then(function (result) {
      resultResolved = true;
      pendingResult = result;
      if (self.state === STATES.RESULT || self._diceStopped) {
        self._showResultData(result);
      }
    }).catch(function (err) {
      resultResolved = true;
      pendingError = err;
      if (self.state === STATES.RESULT || self._diceStopped) {
        self._handleResultError();
      }
    });

    this._diceStopped = false;
    this.dice.roll(finalFace, 1500, function () {
      self._diceStopped = true;
      if (resultResolved) {
        if (pendingResult) {
          self._showResultData(pendingResult);
        } else if (pendingError) {
          self._handleResultError();
        }
      }
    });
  };

  DestinyDice.prototype._showResultData = function (result) {
    this.currentResult = result;
    this.state = STATES.RESULT;
    this.roundNum++;
    this.accumulatedChoices.push(result.choice);
    this._saveRound(result);
    this._renderCount();

    this.elements.roundNum.textContent = this.roundNum;
    this.elements.resultCareer.textContent = result.career;
    this.elements.resultCity.textContent = result.city;
    this.elements.resultVerdict.textContent = result.verdict;

    var remaining = getRemainingPlays();
    if (remaining <= 0) {
      this.elements.nextBtnText.textContent = '生成完整人生';
    } else {
      this.elements.nextBtnText.textContent = '再掷一次';
    }

    this._showResult();
    this._renderTags();
    this._hideErrorToast();
    this.elements.diceHint.textContent = '这就是你的平行人生……';
  };

  DestinyDice.prototype._handleResultError = function () {
    if (!this.hasRetried) {
      this._showErrorToast('命运信号弱，重掷一次？');
      this.state = STATES.RESULT;
    } else {
      var fallback = generateFallbackResult(this.currentChoice);
      this._showResultData(fallback);
    }
  };

  DestinyDice.prototype._handleRetry = function () {
    this.hasRetried = true;
    this._hideErrorToast();

    var self = this;
    this.state = STATES.ROLLING;
    this._renderState();

    var finalFace = Math.floor(Math.random() * 6) + 1;

    this.dice.roll(finalFace, 1200, function () {
      var fallback = generateFallbackResult(self.currentChoice);
      self._showResultData(fallback);
    });
  };

  DestinyDice.prototype._handleNext = function () {
    var remaining = getRemainingPlays();
    if (remaining <= 0) {
      this.state = STATES.FINISHED;
      this._renderState();
      return;
    }

    this.state = STATES.CHOOSING;
    this.currentChoice = null;
    this.currentResult = null;
    this.hasRetried = false;
    this._diceStopped = false;
    this._hideResult();
    this._hideErrorToast();
    this._showChoices();
    this.dice.setFace(1);
    this.elements.diceHint.textContent = '选择一个方向，掷出你的命运';
  };

  DestinyDice.prototype._copyResult = function () {
    if (!this.currentResult) return;

    var text = '【平行人生 · 第' + this.roundNum + '局】\n' +
      '抉择：' + CHOICE_LABELS[this.currentResult.choice] + '\n' +
      '职业：' + this.currentResult.career + '\n' +
      '城市：' + this.currentResult.city + '\n' +
      '判词：' + this.currentResult.verdict;

    var self = this;
    var fallbackCopy = function () {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        self._showCopyTip();
      } catch (e) {
        console.error('Copy failed:', e);
      }
      document.body.removeChild(textarea);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        self._showCopyTip();
      }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  DestinyDice.prototype._showCopyTip = function () {
    var self = this;
    this.elements.copyTip.classList.remove('hidden');
    setTimeout(function () {
      self.elements.copyTip.classList.add('hidden');
    }, 2000);
  };

  DestinyDice.prototype._handleGotoFull = function () {
    var data = loadGameData();
    var choices = data && data.rounds ? data.rounds.map(function (r) { return r.choice; }) : [];
    alert('即将前往「生成完整平行人生」页面\n\n累积抉择标签：' + choices.map(function (c) { return CHOICE_LABELS[c]; }).join('、') + '\n\n（此处接入正式穿越流程）');
  };

  document.addEventListener('DOMContentLoaded', function () {
    new DestinyDice();
  });

})();
