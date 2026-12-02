(() => {
  "use strict";

  // 用独立模块组织单文件脚本，让 file:// 打开时也能运行。
  const CONFIG = Object.freeze({
    maxHp: 5,
    lowHp: 2,
    tipsyHp: 3,
    minCups: 3,
    maxCups: 6,
    maxItems: 2,
    damage: 1,
    boostedDamage: 2,
    holdMs: 1200,
    timing: { pour: 1120, shuffle: 760, freeze: 150, glass: 175, drink: 720, skip: 850, swap: 410, blink: 120 },
    enemyTiming: { inspect: 840, itemWindup: 440, itemResult: 760, choose: 700, raise: 620, decisive: 650, result: 1040 },
    enemyGamble: { maxExpectedLoss: 2 / 3, chancePerSpareHp: .2 },
    endingTiming: { settle: 570, afterLine: 320, raise: 1060, blackout: 720, shatter: 1460, depart: 2380, flare: 680 },
    firstPourMs: 1470,
  });

  const LIQUIDS = {
    spirit: { name: "地狱烈酒", short: "烈酒" },
    water: { name: "醒酒气泡水", short: "气泡水" },
  };
  const ITEMS = {
    sniff: { name: "调酒师嗅闻器", tip: "查看所选酒杯里的液体", weight: 35 },
    coffee: { name: "浓缩黑咖啡", tip: "恢复 1 点清醒值", weight: 10 },
    boost: { name: "幽蓝原浆滴管", tip: "点燃所选的酒杯，杯中烈酒伤害升为 2 点", weight: 35 },
    charm: { name: "病娇魅惑话题", tip: "跳过对手的下一次行动", weight: 20 },
  };
  const MOODS = {
    normal: { label: "优雅微笑", asset: "demon_normal.webp" },
    yandere: { label: "病娇黑化", asset: "demon_yandere.webp" },
    tipsy: { label: "脸红微醺", asset: "demon_tipsy.webp" },
    drunk: { label: "烂醉趴桌", asset: "demon_drunk.webp" },
  };

  // 以后添加剧情事件时，可以给它单独的触发条件和台词池。
  const LINES = {
    opening: [
      "在地狱，酒钱用清醒来付。亲爱的，你先挑杯。",
      "来吧，亲爱的。今夜总得有人先醉。",
      "坐近些。我想亲眼看看，你能清醒到第几杯。",
    ],
    round: [
      "空杯撤了。刚才那一轮的账，我们慢慢算。",
      "酒还没喝完呢。我把新的杯子洗好了，你舍得走？",
      "再倒一轮。你记得数酒，我记得数你脸红了几次。",
    ],
    shuffle: [
      "数清楚了吗？现在，闭一只眼。另一只用来看我。",
      "酒杯转一圈。猜猜看，哪一杯成了我的心意？",
    ],
    enemy: [
      "手借我一下。放心，我在挑杯子。",
      "等着，我想亲自给你挑一杯。",
      "轮到我了。你要不要猜，我最喜欢哪一杯？",
    ],
    enemyOffer: [
      "这杯给你。拿稳了。",
      "选好了。就喝这一杯。",
    ],
    enemySelf: [
      "这一杯，我自己来。",
      "先看着我喝。眼睛别挪开。",
    ],
    enemyGamble: [
      "这杯我也没把握。赌一次。",
      "要是气泡水，我就接着喝。看好了。",
    ],
    enemySelfWater: [
      "是气泡水。亲爱的，手先别伸。",
      "还是我的回合。让我再挑一杯。",
    ],
    enemyLast: [
      "最后一杯。慢点，别漏看了。",
      "桌上就剩这一杯了。看着。",
    ],
    enemyDecisive: [
      "先别眨眼。这一杯值得看清楚。",
      "把手放在桌上。等杯底碰到桌面，再松开。",
    ],
    playerSpirit: [
      "慢慢咽。你的耳尖已经替你认输了。",
      "辣吗？你刚才捏紧杯沿的样子，我很喜欢。",
      "你喝下去的时候，连眼睛都在撒谎。明明很烫。",
    ],
    lowPlayer: [
      "再醉一点呀。你一清醒，就老想着走。",
      "只剩这么一点清醒了？太好了。余下的夜都归我。",
      "手都在抖了还逞强。来，把旁边那把椅子拖近些。",
    ],
    demonSpirit: [
      "嗯……这一杯是敬我的？那我连烫都认了。",
      "嘶。你下手比你看起来狠。再敬我一次？",
    ],
    tipsy: [
      "你刚刚看见我脸红了？靠过来，我再让你看一眼。",
      "别笑嘛……桌上肯定有两只你的手。我牵哪一只？",
      "我还能挑杯子。你先、先别晃。",
    ],
    drunk: [
      "我才没醉……你帮我把地板扶稳就行。",
      "嘘……桌子借我趴一下。你坐着，等我数到三。",
      "别拽我的角。它们比我先……先睡一会儿。",
    ],
    water: [
      "这么清凉？我还以为你会哭着叫我的名字。",
      "气泡破了。胆量可别跟它一起跑掉。",
    ],
    cheat: [
      "手真快。可惜我一直在看你的手。再让我抓一次试试？",
      "刚才是杯子自己跑过去的？好啊，那我也只盯着你看。",
      "我逮到你了，亲爱的。下回挪杯子时，眼睛看我。",
    ],
    cheatSlip: [
      "……你刚才动的是哪杯？",
      "等等。我刚刚闻的那杯呢？",
    ],
    skipDemon: [
      "等等。你刚才说喜欢我的眼睛……哪一边？",
      "这个话题我喜欢。杯子先放着，你再说一遍。",
    ],
    skipPlayer: [
      "别急着伸手。看我。对，就这么看着我。",
      "你刚才走神了。那我就替你多倒一次酒。",
    ],
  };

  const ENDINGS = {
    night: {
      title: "永夜特调",
      mood: "yandere",
      line: "终于喝不动了？太好了……这间酒吧没有出口，从现在起，你只需要每天陪我喝这一杯。",
      caption: "你已经记不清，这是她为你倒的第几杯。",
      delivery: { density: 15, pace: 2.7, pause: 2.9, volume: .94 },
    },
    victory: {
      title: "反客为主",
      mood: "drunk",
      line: "作弊……你绝对在酒里动了手脚……不准走……再陪我喝一杯……",
      delivery: { density: 12, pace: 1.85, pause: 3.65, volume: .49 },
    },
    betrayal: {
      title: "清醒的背叛",
      mood: "drunk",
      caption: "身后的酒杯碎了。这一次，你没有回头。",
    },
    accomplice: {
      title: "共犯",
      mood: "tipsy",
      line: "原来你比我还要疯……那这局算平手，永远别想走了。",
      caption: "这一次，是你亲手点燃了最后一杯。",
      delivery: { density: 13, pace: 2.65, pause: 3, volume: .92 },
    },
  };

  const other = side => side === "player" ? "demon" : "player";
  const pick = (values, random = Math.random) => values[Math.floor(random() * values.length)];
  const int = (min, max, random) => min + Math.floor(random() * (max - min + 1));
  const number = value => String(value).padStart(2, "0");
  const pauseMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const dialogueFor = (() => {
    const previous = new Map();
    return event => {
      const alternatives = LINES[event].filter(line => line !== previous.get(event));
      const line = pick(alternatives);
      previous.set(event, line);
      return line;
    };
  })();

  const Rules = (() => {
    function newMatch() {
      const actor = () => ({ hp: CONFIG.maxHp, items: [], skip: false, seen: new Set() });
      return {
        sides: { player: actor(), demon: actor() },
        turn: "player", phase: "intro", round: 0, cups: [], mix: { spirit: 0, water: 0 },
        selected: null, swapFirst: null, swapMode: false, cheated: false, winner: null,
      };
    }

    function drawItem(inventory, random) {
      const pool = Object.entries(ITEMS).filter(([kind, item]) => item.weight > 0 && !inventory.includes(kind));
      if (!pool.length) return null;
      let roll = random() * pool.reduce((total, [, item]) => total + item.weight, 0);
      for (const [kind, item] of pool) {
        if (roll < item.weight) return kind;
        roll -= item.weight;
      }
      return pool.at(-1)[0];
    }

    function refillItems(inventory, round, random) {
      if (round < 2 || inventory.length >= CONFIG.maxItems) return;
      const kind = round === 2 ? "sniff" : drawItem(inventory, random);
      if (kind && !inventory.includes(kind)) inventory.push(kind);
    }

    function pourCups(state, random) {
      const first = state.round === 1;
      const count = first ? int(3, 4, random) : int(CONFIG.minCups, CONFIG.maxCups, random);
      const spirit = first && count === 4 ? 2 : int(1, count - 1, random);
      state.mix = { spirit, water: count - spirit };
      state.cups = Array.from({ length: count }, (_, id) => ({
        id, type: id < spirit ? "spirit" : "water", open: false, boosted: false,
      }));
      // 倒酒时只公布总数，公开洗杯动画也没有可追踪的已知初始摆位。
      shuffle(state, random);
    }

    function startRound(state, turn, random = Math.random) {
      state.round++;
      state.turn = turn;
      pourCups(state, random);
      state.selected = null;
      state.swapMode = false;
      state.swapFirst = null;
      state.cheated = false;
      for (const side of Object.values(state.sides)) {
        side.seen.clear();
        refillItems(side.items, state.round, random);
      }
    }

    function shuffle(state, random = Math.random) {
      for (let i = state.cups.length - 1; i > 0; i--) {
        const j = int(0, i, random);
        [state.cups[i], state.cups[j]] = [state.cups[j], state.cups[i]];
      }
    }

    function unopened(state, index) {
      const cup = state.cups[index];
      return cup && !cup.open ? cup : null;
    }

    function remainingMix(state) {
      const remaining = { ...state.mix };
      // 剩余总数只用公开倒酒量和已经开过的杯子推算。
      for (const cup of state.cups) {
        if (cup.open) remaining[cup.type]--;
      }
      return remaining;
    }

    function active(state, side) {
      return state.turn === side && state.phase === (side === "player" ? "ready" : "enemy");
    }

    function canUse(state, side, kind, index) {
      if (!active(state, side) || !state.sides[side].items.includes(kind)) return false;
      const cup = unopened(state, index);
      if (kind === "sniff") return Boolean(cup && !state.sides[side].seen.has(cup.id));
      if (kind === "boost") return Boolean(cup && !cup.boosted);
      if (kind === "coffee") return state.sides[side].hp < CONFIG.maxHp;
      return kind === "charm" && !state.sides[other(side)].skip;
    }

    function use(state, side, slot, index) {
      const actor = state.sides[side];
      const kind = actor.items[slot];
      if (!canUse(state, side, kind, index)) return null;
      const cup = unopened(state, index);
      actor.items.splice(slot, 1);
      if (kind === "sniff") actor.seen.add(cup.id);
      if (kind === "boost") cup.boosted = true;
      if (kind === "coffee") actor.hp = Math.min(CONFIG.maxHp, actor.hp + 1);
      if (kind === "charm") state.sides[other(side)].skip = true;
      return { kind, type: cup?.type, index };
    }

    function canSwap(state) {
      return active(state, "player") && state.sides.player.hp <= CONFIG.lowHp
        && !state.cheated && state.cups.filter(cup => !cup.open).length >= 2;
    }

    function swap(state, first, second) {
      if (!canSwap(state) || first === second || !unopened(state, first) || !unopened(state, second)) return null;
      const cups = state.cups;
      [cups[first], cups[second]] = [cups[second], cups[first]];
      // 玩家随着杯子追踪嗅闻结果。绯夜没盯清换杯，丢失对这两杯的私有判断。
      const lostReadings = [cups[first].id, cups[second].id].filter(id => state.sides.demon.seen.delete(id));
      if (state.selected === first) state.selected = second;
      else if (state.selected === second) state.selected = first;
      state.cheated = true;
      state.swapMode = false;
      state.swapFirst = null;
      return lostReadings;
    }

    function drink(state, from, to, index) {
      const cup = unopened(state, index);
      const committed = state.phase === "freeze" && state.turn === from;
      if ((!active(state, from) && !committed) || !cup || state.winner) return null;
      cup.open = true;
      const damage = cup.type === "water" ? 0 : (cup.boosted ? CONFIG.boostedDamage : CONFIG.damage);
      const target = state.sides[to];
      const before = target.hp;
      target.hp = Math.max(0, target.hp - damage);
      if (target.hp === 0) state.winner = other(to);
      const extra = from === to && cup.type === "water";
      state.selected = null;
      return { from, to, index, type: cup.type, damage: before - target.hp, boosted: cup.boosted, extra, next: extra ? from : other(from) };
    }

    return { newMatch, startRound, shuffle, unopened, remainingMix, active, canUse, use, canSwap, swap, drink };
  })();

  const Opponent = (() => {
    // 决策只拿到杯位、鬼火和概率。未知杯的液体不参与打分。
    function odds(state) {
      const seen = state.sides.demon.seen;
      const cups = state.cups.flatMap((cup, index) => cup.open ? [] : [{
        index, boosted: cup.boosted, chance: seen.has(cup.id) ? Number(cup.type === "spirit") : null,
      }]);
      const unknownCount = cups.filter(cup => cup.chance === null).length;
      const knownSpirits = cups.filter(cup => cup.chance === 1).length;
      const estimate = unknownCount ? (Rules.remainingMix(state).spirit - knownSpirits) / unknownCount : 0;
      return cups.map(cup => ({ ...cup, chance: cup.chance ?? estimate }));
    }

    function drink(state, random = Math.random) {
      const { player, demon } = state.sides;
      const choices = odds(state).flatMap(cup => {
        const damage = cup.boosted ? CONFIG.boostedDamage : CONFIG.damage;
        const risk = cup.chance * damage;
        return [
          { ...cup, damage, to: "demon", value: (1 - cup.chance) * 1.1 - risk * (demon.hp <= damage ? 3 : 1.25) + random() * .22 },
          { ...cup, damage, to: "player", value: risk + (player.hp <= damage ? cup.chance * 1.6 : 0) + random() * .22 },
        ];
      }).sort((a, b) => b.value - a.value);
      const sureWin = choices.find(choice => choice.to === "player" && choice.chance === 1 && player.hp <= choice.damage);
      if (sureWin) return sureWin;
      const best = choices[0];
      if (!best || best.to === "demon" || choices.some(choice => choice.chance === 0)) return best;

      // 有机会连动时，清醒值充足就偶尔承担一次可承受的自饮风险。
      const { maxExpectedLoss, chancePerSpareHp } = CONFIG.enemyGamble;
      const gamble = choices.find(choice => choice.to === "demon" && choice.chance < 1
        && demon.hp > choice.damage && choice.chance * choice.damage <= maxExpectedLoss);
      if (!gamble) return best;
      const willingness = (1 - gamble.chance) * (demon.hp - gamble.damage) * chancePerSpareHp;
      return random() < willingness ? gamble : best;
    }

    function item(state, random = Math.random) {
      const actor = state.sides.demon;
      const options = odds(state);
      const unknown = options.find(cup => cup.chance > 0 && cup.chance < 1);
      const spirit = options.filter(cup => !cup.boosted).sort((a, b) => b.chance - a.chance)[0];
      const candidates = [
        { kind: "coffee", chance: actor.hp <= 2 ? 1 : .62 },
        { kind: "sniff", index: unknown?.index, chance: .85 },
        { kind: "boost", index: spirit?.index, chance: (spirit?.chance ?? 0) * .94 },
        { kind: "charm", chance: .46 },
      ];
      const choice = candidates.find(({ kind, index, chance }) =>
        chance > 0 && Rules.canUse(state, "demon", kind, index) && random() < chance);
      return choice ? { ...choice, slot: actor.items.indexOf(choice.kind) } : null;
    }

    return { item, drink };
  })();

  const DIALOGUE_SOUND = {
    normal: { pitch: 356, step: .073, length: .046, fall: .97, notes: [0, 2, 0, 4, 1, -2] },
    yandere: { pitch: 289, step: .068, length: .044, fall: .92, notes: [0, -3, 1, 6, 0, -4] },
    tipsy: { pitch: 334, step: .092, length: .054, fall: .87, notes: [0, 5, -1, 3, -4, -2] },
    drunk: { pitch: 247, step: .125, length: .067, fall: .82, notes: [1, 0, -3, -1, -4, -5] },
  };

  // 把对白转成短音节奏。标点留空，长句减少采样，避免叮得过密。
  function dialogueNotes(text, mood, { density = 11, pace = 1, pause = 1, volume = 1 } = {}) {
    const style = DIALOGUE_SOUND[mood];
    const letters = /[\p{L}\p{N}]/u;
    const tokens = text.match(/[\p{L}\p{N}]|[，、。！？；：,.!?…—]+/gu) ?? [];
    const count = tokens.filter(token => letters.test(token)).length;
    const stride = Math.max(1, Math.ceil(count / density));
    let cursor = 0;
    let spoken = 0;
    let startsPhrase = true;
    const notes = [];
    for (const token of tokens) {
      if (!letters.test(token)) {
        const breakTime = pause > 1 && /[…—]/.test(token) ? .17 : /[。！？.!?…—]/.test(token) ? .12 : .065;
        cursor += breakTime * pause;
        startsPhrase = true;
        continue;
      }
      if (startsPhrase || spoken % stride === 0) {
        const number = notes.length;
        const semitones = style.notes[number % style.notes.length] + token.codePointAt(0) % 3 - 1;
        const pitch = style.pitch * 2 ** (semitones / 12);
        notes.push({
          offset: cursor, pitch, endPitch: pitch * style.fall,
          length: style.length * Math.sqrt(pace), volume: (startsPhrase ? .092 : .068) * volume,
        });
        cursor += style.step * pace * (number % 3 === 1 ? 1.16 : 1);
      }
      startsPhrase = false;
      spoken++;
    }
    return notes;
  }

  // 从已解码的曲子定位低频明显抬升的一拍，保留起音再切回高潮。
  function findClimax(buffer) {
    const samples = buffer.getChannelData(0);
    const stride = Math.max(1, Math.floor(buffer.sampleRate / 1500));
    const width = Math.round(buffer.sampleRate * .16 / stride);
    const bass = [];
    let low = 0;
    let floor = 0;
    let power = 0;
    for (let offset = 0, count = 0; offset < samples.length; offset += stride) {
      low += .42 * (samples[offset] - low);
      floor += .14 * (low - floor);
      power += (low - floor) ** 2;
      if (++count < width) continue;
      bass.push(Math.sqrt(power / width));
      count = 0;
      power = 0;
    }
    let best = Math.floor(bass.length / 4);
    let bestScore = 0;
    for (let index = Math.max(4, Math.floor(bass.length * .12)); index < bass.length - 19; index++) {
      const before = (bass[index - 4] + bass[index - 3] + bass[index - 2] + bass[index - 1]) / 4;
      const after = (bass[index] + bass[index + 1] + bass[index + 2]) / 3;
      const score = (after - before) * Math.sqrt(after) * Math.min(1, bass[index] / (after || 1));
      if (score <= bestScore) continue;
      best = index;
      bestScore = score;
    }
    return Math.max(0, best * width * stride / buffer.sampleRate - .055);
  }

  const createAudio = () => {
    let context;
    let master;
    let effectsGate;
    let noiseBuffer;
    let musicBuffer;
    let musicLoading = false;
    let music;
    let musicMode = "match";
    let climaxOffset = 0;
    let musicStartAt = null;
    let ambient;
    let muted = false;
    let effectsSilenced = false;
    let daze = 0;
    let pendingSpeech;
    const heartVoices = new Set();
    const dialogueVoices = new Set();
    const matchMusicLevel = .145;
    const climaxMusicLevel = .28;

    function decodeMatchMusic() {
      if (typeof MATCH_MUSIC_MP3 !== "string") {
        musicLoading = false;
        return;
      }
      const binary = atob(MATCH_MUSIC_MP3);
      const bytes = new Uint8Array(binary.length);
      for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
      context.decodeAudioData(bytes.buffer).then(buffer => {
        musicBuffer = buffer;
        climaxOffset = findClimax(buffer);
        syncMusic();
      }).catch(() => {}).finally(() => { musicLoading = false; });
    }

    function requestMatchMusic() {
      if (!context || musicBuffer || musicLoading) return;
      musicLoading = true;
      if (typeof MATCH_MUSIC_MP3 === "string") {
        decodeMatchMusic();
        return;
      }
      // 等首轮可以选杯后再下载配乐，避免和开场抢带宽。
      const script = document.createElement("script");
      script.src = "assets/clarity-loss-audio.js";
      script.fetchPriority = "low";
      script.addEventListener("load", decodeMatchMusic, { once: true });
      script.addEventListener("error", () => { musicLoading = false; script.remove(); }, { once: true });
      document.head.append(script);
    }

    function unlock() {
      if (muted) return;
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        if (!context) {
          context = new Context();
          master = context.createGain();
          effectsGate = context.createGain();
          effectsGate.gain.value = effectsSilenced ? 0 : 1;
          master.gain.value = .57;
          master.connect(context.destination);
          effectsGate.connect(master);
          noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
          const data = noiseBuffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          if (musicStartAt !== null) requestMatchMusic();
        }
        if (context.state !== "running") context.resume().then(syncOutput).catch(() => {});
        else syncOutput();
      } catch {
        // 音频设备不可用时，游戏逻辑和输入照常进行。
      }
    }

    function envelope(from, peak, end, attack = .016) {
      const node = context.createGain();
      node.gain.setValueAtTime(.0001, from);
      node.gain.exponentialRampToValueAtTime(peak, from + attack);
      node.gain.exponentialRampToValueAtTime(.0001, end);
      node.connect(effectsGate);
      return node;
    }

    function tone(fromHz, toHz, time, volume, delay = 0, type = "sine", voices) {
      const from = context.currentTime + delay;
      const end = from + time;
      const oscillator = context.createOscillator();
      const gain = envelope(from, volume, end, voices === dialogueVoices ? .006 : .016);
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(fromHz, from);
      oscillator.frequency.exponentialRampToValueAtTime(toHz, end);
      oscillator.connect(gain);
      oscillator.start(from);
      oscillator.stop(end + .02);
      voices?.add(oscillator);
      oscillator.onended = () => {
        voices?.delete(oscillator);
        oscillator.disconnect();
        gain.disconnect();
      };
    }

    function burst(type, frequency, time, volume, delay = 0) {
      const from = context.currentTime + delay;
      const end = from + time;
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = envelope(from, volume, end);
      source.buffer = noiseBuffer;
      filter.type = type;
      filter.frequency.setValueAtTime(frequency, from);
      source.connect(filter).connect(gain);
      source.start(from, Math.random() * .6);
      source.stop(end);
      source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    }

    function play(event, strength = 0) {
      if (!context || context.state !== "running" || muted || effectsSilenced) return;
      if (event === "heart") {
        tone(102, 42, .13, .17 + strength * .14, 0, "sine", heartVoices);
        tone(81, 39, .12, .11 + strength * .07, .115, "sine", heartVoices);
      } else if (event === "water") {
        burst("highpass", 3200, .48, .26);
        tone(920, 420, .095, .093, 0, "triangle");
        tone(569, 923, .14, .041, .12);
      } else if (event === "spirit") {
        tone(99, 35, .58, .44, 0, "triangle");
        tone(54, 28, .52, .26, .06);
        burst("lowpass", 460, .48, .42);
      } else if (event === "glass") {
        burst("highpass", 2550, .12, .15);
        tone(1840, 1530, .19, .12, 0, "triangle");
        tone(2870, 2550, .13, .069, .012);
        tone(470, 227, .092, .13, 0, "triangle");
      } else if (event === "entryChair") {
        burst("bandpass", 270, .42, .18);
        tone(119, 55, .37, .13, 0, "triangle");
        tone(67, 61, 1.36, .064);
      } else if (event === "entryVoice") {
        tone(359, 347, .055, .085, 0, "triangle");
        tone(305, 292, .068, .082, .125, "triangle");
      } else if (event === "entryGlass") {
        tone(1830, 1600, .18, .095, 0, "triangle");
        tone(2670, 2510, .23, .064, .014);
        tone(370, 221, .078, .088);
      } else if (event === "shuffle") {
        burst("bandpass", 1250, .22, .19);
        tone(450, 300, .089, .063, .05, "triangle");
        tone(525, 350, .12, .054, .17, "triangle");
      } else if (event === "item") {
        tone(541, 630, .093, .045);
        tone(690, 841, .15, .057, .067);
      } else if (event === "depart") {
        [0, .28, .57, .9, 1.22].forEach((delay, step) => {
          const level = 1 / (1 + step * .65);
          tone(117 - step * 8, 45, .15, .21 * level, delay, "triangle");
          burst("bandpass", 680 - step * 75, .12, .17 * level, delay);
        });
      } else if (event === "shatter") {
        burst("highpass", 2900, .42, .30);
        tone(610, 193, .18, .14, 0, "triangle");
        [2670, 3760, 1930, 3290, 2230].forEach((pitch, index) => {
          tone(pitch, pitch * .83, .10 + index * .021, .085 - index * .012, index * .034, "triangle");
        });
      } else if (event === "endingFlame") {
        burst("bandpass", 1450, .29, .18);
        tone(82, 35, .46, .20);
      } else {
        tone(520, 390, .09, .038, 0, "triangle");
      }
    }

    function syncDaze() {
      if (!context || context.state !== "running") return;
      if (!ambient && daze > 0 && !muted) {
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();
        source.buffer = noiseBuffer;
        source.loop = true;
        filter.type = "lowpass";
        filter.frequency.value = 185;
        gain.gain.value = 0;
        source.connect(filter).connect(gain).connect(effectsGate);
        source.start();
        ambient = { source, gain };
      }
      if (ambient) ambient.gain.gain.setTargetAtTime(muted ? 0 : .092 * daze, context.currentTime, .25);
    }

    function setDaze(value) {
      daze = value;
      syncDaze();
    }

    function setMuted(value) {
      muted = value;
      if (muted) stopSpeech();
      if (master) master.gain.setTargetAtTime(muted ? 0 : .57, context.currentTime, .04);
      if (!muted) unlock();
      syncDaze();
    }

    function stopVoices(voices) {
      for (const voice of voices) voice.stop(context.currentTime);
      voices.clear();
    }

    function stopHeart() {
      stopVoices(heartVoices);
    }

    function stopSpeech() {
      pendingSpeech = null;
      stopVoices(dialogueVoices);
    }

    function resetMusic(fade = .022) {
      musicStartAt = null;
      if (!music) return;
      const { source, level, from } = music;
      music = null;
      const now = context.currentTime;
      if (now < from) {
        source.stop(now);
      } else {
        if (level.cancelAndHoldAtTime) level.cancelAndHoldAtTime(now);
        else level.cancelScheduledValues(now);
        level.setTargetAtTime(0, now, fade);
        source.stop(now + fade * 4.6);
      }
    }

    // 首次扣点只登记一次。解码晚到或当时静音，都复用同一个起播请求。
    function startMusic(delayMs) {
      if (musicMode === "off" || musicStartAt !== null) return;
      musicStartAt = performance.now() + delayMs;
      requestMatchMusic();
      syncMusic();
    }

    function syncMusic() {
      if (musicMode === "off" || musicStartAt === null || music || !musicBuffer || context.state !== "running") return;
      const from = context.currentTime + Math.max(0, (musicStartAt - performance.now()) / 1000);
      const climax = musicMode === "climax";
      const source = context.createBufferSource();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      source.buffer = musicBuffer;
      source.loop = true;
      filter.type = climax ? "lowshelf" : "lowpass";
      filter.frequency.value = climax ? 125 : musicMode === "muffled" ? 270 : context.sampleRate / 2;
      filter.gain.value = climax ? 4 : 0;
      source.connect(filter).connect(gain).connect(master);
      const level = gain.gain;
      level.value = 0;
      level.setTargetAtTime(climax ? climaxMusicLevel : matchMusicLevel, from, climax ? .018 : .08);
      music = { source, level, from, filter };
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      source.start(from, climax ? climaxOffset : 0);
    }

    function setMusicMode(mode) {
      musicMode = mode;
      if (mode === "muffled") {
        if (music) {
          const now = context.currentTime;
          music.filter.frequency.setTargetAtTime(270, now, .071);
        } else startMusic(0);
        return;
      }
      resetMusic(mode === "off" ? .008 : .022);
      if (mode === "climax") startMusic(0);
    }

    function flushSpeech() {
      if (!pendingSpeech || !context || context.state !== "running" || muted || effectsSilenced) return;
      const { notes, at } = pendingSpeech;
      pendingSpeech = null;
      const delay = Math.max(0, (at - performance.now()) / 1000);
      for (const note of notes) {
        tone(note.pitch, note.endPitch, note.length, note.volume, delay + note.offset, "triangle", dialogueVoices);
      }
    }

    function speak(notes, delayMs = 0) {
      stopSpeech();
      if (muted || effectsSilenced) return;
      pendingSpeech = { notes, at: performance.now() + delayMs };
      flushSpeech();
    }

    function syncOutput() {
      syncDaze();
      syncMusic();
      flushSpeech();
    }

    function setEffectsSilenced(value) {
      effectsSilenced = value;
      // 饮用顿帧只暂停环境声和音效，配乐直达总音量。
      if (effectsGate) effectsGate.gain.setValueAtTime(value ? 0 : 1, context.currentTime);
      if (value) {
        stopHeart();
        stopSpeech();
      }
    }

    return { unlock, play, startMusic, requestMatchMusic, setMusicMode, setDaze, setMuted, stopHeart, setEffectsSilenced, speak, stopSpeech };
  };

  const View = (() => {
    const byId = id => document.getElementById(id);
    const game = byId("game");
    const refs = Object.fromEntries([
      "round", "turn", "player-status", "player-mood", "player-hp", "demon-status",
      "demon-mood", "demon-hp", "spirits", "waters", "remaining-spirits", "remaining-waters", "pour-live", "inventory-count", "selection",
      "action-hint", "drink-self", "drink-demon", "cheat", "cheat-state", "speaker",
      "line", "feedback", "intoxication", "rules", "rules-open", "result", "result-title", "result-line",
      "result-round", "restart", "sound", "portrait-frames", "portrait-png", "portrait-svg", "console",
      "ending-title", "ending-choices", "ending-leave", "ending-ignite", "ending-veil",
      "gesture", "gesture-png", "gesture-svg", "splash", "stage-camera", "drift-pointer",
      "entry-invite", "intro-start", "intro-skip", "entry-glass",
    ].map(id => [id, byId(id)]));
    const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
    const write = (node, value) => { if (node.textContent !== String(value)) node.textContent = value; };
    const glasses = byId("cups");
    const items = byId("items");
    const slots = [];
    const toolSlots = [];
    const pips = {};
    const portraits = new Map();
    let baseMood = "normal";
    let visualMood = "normal";
    let endingMood;
    let lipFrame;
    let blinking = false;
    let blinkEnd;
    let resetEffect;
    let resetShot;
    let track;
    let driftFrame = 0;
    const glassArt = [
      '<svg class="glass-svg" width="76" height="87" viewBox="0 0 76 87" aria-hidden="true">',
      '<ellipse cx="38" cy="77" rx="28" ry="7" fill="#130a18" opacity=".58"/>',
      '<path d="M11 27 17 67Q18 75 38 76q20-1 21-9l6-40Z" fill="#371e49" fill-opacity=".64" stroke="#c8a9cc" stroke-opacity=".72" stroke-width="1.3"/>',
      '<path class="glass-fill" d="M15 40q24-7 46 0l-5 26q-2 5-18 6-16 0-18-6Z" opacity=".82"/>',
      '<ellipse class="glass-haze" cx="38" cy="40" rx="23" ry="5.5" opacity=".58"/>',
      '<path d="M16 44q22 7 44 0l-1 5q-21 7-42 0Z" fill="#eac6f4" opacity=".14"/>',
      '<path d="M12 30q2 4 11 6l5 37m-12-18 4 15m34-34-5 37m12-38-6 32M29 69q8 4 18 1" stroke="#efd6ec" stroke-linecap="round" stroke-width="1.15" opacity=".38" fill="none"/>',
      '<ellipse cx="38" cy="27" rx="27" ry="7.6" fill="#563b66" fill-opacity=".35" stroke="#ebd0e9" stroke-width="1.3"/>',
      '<path class="glass-glint" d="M12 28q1 6 26 7 24-1 26-7m-42 42q15 7 31 0" stroke-width="1.4" fill="none" opacity=".83"/>',
      '<path d="m16 23 8-2m35 7 2 1M26 52l1 6m25-6-1 5" stroke="#fff1f7" stroke-linecap="round" stroke-width="1.1" opacity=".78"/>',
      '<circle class="glass-haze" cx="34" cy="51" r="1.6" opacity=".65"/><circle class="glass-haze" cx="43" cy="62" r="1.8" opacity=".48"/><circle class="glass-haze" cx="48" cy="47" r="1.4" opacity=".59"/>',
      '</svg>',
    ].join("");
    refs["entry-glass"].innerHTML = glassArt;

    for (let index = 0; index < CONFIG.maxCups; index++) {
      const button = document.createElement("button");
      button.className = "cup";
      button.type = "button";
      button.dataset.slot = index;
      button.innerHTML = '<span class="cup-art">' + glassArt + '<span class="cup-fire" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'
        + '<span class="cup-gaze" aria-hidden="true">' + icon("eye") + '</span></span><span class="cup-number">' + number(index + 1) + '</span><span class="cup-note"></span>';
      glasses.append(button);
      slots.push(button);
    }
    for (let index = 0; index < CONFIG.maxItems; index++) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.item = index;
      button.className = "item empty";
      items.append(button);
      toolSlots.push(button);
    }
    for (const side of ["player", "demon"]) {
      pips[side] = Array.from({ length: CONFIG.maxHp }, () => document.createElement("i"));
      byId(side + "-pips").append(...pips[side]);
    }

    function loadArt(image, path, ready, failed = () => {}) {
      const decode = () => {
        if (image.decode) image.decode().then(ready, ready);
        else queueMicrotask(ready);
      };
      const requested = image.hasAttribute("src");
      if (requested && image.complete) {
        if (image.naturalWidth) decode();
        else queueMicrotask(failed);
        return;
      }
      image.addEventListener("load", decode, { once: true });
      image.addEventListener("error", failed, { once: true });
      if (!requested) image.src = "assets/" + path;
    }

    // 首屏只请求基准立绘。差分与口型共用同一张图，按演出时机加载。
    const frames = {
      ...Object.fromEntries(Object.entries(MOODS).map(([mood, info]) => [mood, info.asset])),
      blink: "demon_blink.webp",
      think: "demon_think.webp",
    };
    const lips = new Map([...byId("portrait-lips").querySelectorAll("image[data-expression]")]
      .map(image => [image.dataset.expression, image]));
    let enemyExpression;
    let portraitPose;
    let handRequested = false;
    for (const mood of Object.keys(frames)) {
      const image = mood === "normal" ? refs["portrait-png"] : new Image();
      if (mood !== "normal") {
        image.className = "portrait-png";
        image.dataset.expression = mood;
        image.alt = "";
        image.hidden = true;
        refs["portrait-frames"].append(image);
      }
      portraits.set(mood, { image, ready: false, failed: false, requested: false });
    }

    function requestPortrait(mood) {
      const entry = portraits.get(mood);
      if (entry.requested) return;
      entry.requested = true;
      loadArt(entry.image, frames[mood],
        () => {
          entry.ready = true;
          lips.get(mood)?.setAttribute("href", entry.image.src);
          refreshPortrait();
        },
        () => { entry.failed = true; refreshPortrait(); });
    }
    requestPortrait("normal");

    function requestHand() {
      if (handRequested) return;
      handRequested = true;
      loadArt(refs["gesture-png"], "hand_glass.webp", () => {
        refs["gesture-png"].hidden = false;
        refs["gesture-svg"].setAttribute("hidden", "");
      });
    }

    function refreshPortrait() {
      const waitingAtBar = ["approach", "serve", "clink"].includes(game.dataset.intro);
      const showBlink = (blinking || waitingAtBar) && visualMood === "normal";
      const closed = showBlink && portraits.get("blink").ready && portraits.get("normal").ready;
      const displayed = closed ? "blink" : portraits.get(portraitPose)?.ready ? portraitPose : visualMood;
      const preferred = portraits.get(displayed);
      const frame = preferred.ready ? preferred : portraits.get("normal");
      // 差分未就绪时留在基准 PNG，开场始终用同一套立绘。
      const useSvg = !game.dataset.intro && frame.failed;
      for (const entry of portraits.values()) entry.image.hidden = entry !== frame || frame.failed;
      refs["portrait-svg"].toggleAttribute("hidden", !useSvg);
      game.toggleAttribute("data-lip-art", preferred.ready);
      game.toggleAttribute("data-blink", showBlink && (closed || useSvg));
    }

    function endBlink() {
      clearTimeout(blinkEnd);
      if (!blinking) return;
      blinking = false;
      refreshPortrait();
    }

    function syncPortrait() {
      const anticipation = game.dataset.charging === "demon" && ["charge", "freeze", "burst"].includes(game.dataset.shot);
      const expression = ["normal", "yandere"].includes(baseMood) ? enemyExpression : null;
      const nextMood = endingMood ?? (anticipation || expression === "yandere" ? "yandere" : expression ? "normal" : baseMood);
      const nextPose = nextMood === "normal" ? expression : null;
      if (nextMood !== visualMood || nextPose !== portraitPose) endBlink();
      visualMood = nextMood;
      portraitPose = nextPose;
      requestPortrait(visualMood);
      if (portraitPose) requestPortrait(portraitPose);
      game.dataset.mood = visualMood;
      refreshPortrait();
    }

    function scheduleBlink() {
      setTimeout(() => {
        if (!document.hidden && !refs.rules.open && !refs.result.open && !game.dataset.intro && !game.dataset.shot && !game.dataset.ending && !game.dataset.enemyBeat && !pauseMotion.matches && visualMood === "normal") {
          requestPortrait("blink");
          blinking = true;
          refreshPortrait();
          blinkEnd = setTimeout(endBlink, CONFIG.timing.blink);
        }
        scheduleBlink();
      }, 3600 + Math.random() * 2200);
    }
    scheduleBlink();
    document.addEventListener("visibilitychange", () => { if (document.hidden) endBlink(); });

    function clearDrift() {
      cancelAnimationFrame(driftFrame);
      driftFrame = 0;
      track = null;
      refs["drift-pointer"].removeAttribute("data-visible");
    }

    function followDrift() {
      const { tx, ty } = track;
      let dx = (tx - track.x) * .78;
      let dy = (ty - track.y) * .78;
      const distance = Math.hypot(dx, dy);
      const cap = 12;
      if (distance > cap) { dx *= cap / distance; dy *= cap / distance; }
      track.x = tx - dx;
      track.y = ty - dy;
      const rect = refs["stage-camera"].getBoundingClientRect();
      refs["drift-pointer"].style.transform = "translate3d(" + (track.x - rect.left - 11.5) + "px," + (track.y - rect.top - 11.5) + "px,0)";
      refs["drift-pointer"].setAttribute("data-visible", "");
      driftFrame = distance < .16 ? 0 : requestAnimationFrame(followDrift);
    }

    glasses.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse" || game.dataset.shot || !game.hasAttribute("data-drift-active") || pauseMotion.matches || !event.target.closest(".cup:enabled")) {
        clearDrift();
        return;
      }
      const { clientX: x, clientY: y } = event;
      track ??= { x, y };
      track.tx = x;
      track.ty = y;
      if (!driftFrame) driftFrame = requestAnimationFrame(followDrift);
    });
    glasses.addEventListener("pointerleave", clearDrift);

    function paintHealth(state, side, label) {
      const hp = state.sides[side].hp;
      const panel = refs[side + "-status"];
      const total = refs[side + "-hp"];
      if (total.firstChild.nodeValue !== String(hp)) total.firstChild.nodeValue = hp;
      write(refs[side + "-mood"], label);
      panel.toggleAttribute("data-active", Rules.active(state, side));
      panel.setAttribute("aria-label", (side === "player" ? "你" : "恶魔女神") + "，" + label + "，清醒值 " + hp + " / " + CONFIG.maxHp);
      pips[side].forEach((pip, index) => pip.toggleAttribute("data-filled", index < hp));
    }

    function healthCue(side, delta) {
      const panel = refs[side + "-status"];
      panel.querySelector(".health-change")?.remove();
      const tag = document.createElement("span");
      tag.className = "health-change";
      tag.textContent = (delta > 0 ? "+" : "−") + Math.abs(delta);
      tag.setAttribute("aria-hidden", "true");
      panel.dataset.healthChange = delta > 0 ? "gain" : "loss";
      panel.append(tag);
      setTimeout(() => {
        if (tag.parentNode !== panel) return;
        tag.remove();
        delete panel.dataset.healthChange;
      }, 980);
    }

    function paintCups(state, ready, aim, lostReadings) {
      slots.forEach((button, index) => {
        const cup = state.cups[index];
        button.hidden = !cup;
        if (!cup) return;
        const known = state.sides.player.seen.has(cup.id);
        const observed = !cup.open && state.sides.demon.seen.has(cup.id);
        const type = cup.open || known ? cup.type : "hidden";
        const note = type !== "hidden" ? LIQUIDS[type].short : "";
        button.dataset.look = type;
        button.disabled = !ready || cup.open;
        button.toggleAttribute("data-selected", state.selected === index && !state.swapMode);
        button.toggleAttribute("data-swap-first", state.swapFirst === index);
        button.toggleAttribute("data-aim", aim === index);
        button.toggleAttribute("data-open", cup.open);
        button.toggleAttribute("data-boosted", cup.boosted && !cup.open);
        button.toggleAttribute("data-observed", observed);
        button.toggleAttribute("data-observation-lost", !cup.open && lostReadings.includes(cup.id));
        button.setAttribute("aria-pressed", String(state.swapMode ? state.swapFirst === index : state.selected === index));
        const label = number(index + 1) + " 号杯" + (cup.open ? "，已喝完" : "") + (note ? "，" + note : "")
          + (cup.boosted && !cup.open ? "，幽蓝鬼火" : "") + (observed ? "，绯夜闻过" : "");
        button.setAttribute("aria-label", label);
        write(button.querySelector(".cup-note"), note || (cup.boosted ? "鬼火" : ""));
      });
    }

    function paintItems(state, ready) {
      const inventory = state.sides.player.items;
      write(refs["inventory-count"], inventory.length + " / " + CONFIG.maxItems);
      toolSlots.forEach((button, index) => {
        const kind = inventory[index];
        const item = ITEMS[kind];
        button.classList.toggle("empty", !item);
        button.disabled = !item || !ready || state.swapMode || !Rules.canUse(state, "player", kind, state.selected);
        if ((button.dataset.kind || "") !== (kind || "") || !button.firstChild) {
          button.dataset.kind = kind || "";
          button.innerHTML = item ? icon(kind) + "<span>" + item.name + "</span>" : "<span>空位</span>";
        }
        button.title = item ? item.tip : "";
      });
    }

    function paint(state, detail) {
      const { mood, aim, notice, enemyCue, lostReadings } = detail;
      const hp = state.sides.player.hp;
      const progress = (CONFIG.maxHp - hp) / CONFIG.maxHp;
      const ready = Rules.active(state, "player");
      const mayDrink = ready && !state.swapMode && Rules.unopened(state, state.selected);
      const canSwap = Rules.canSwap(state);
      const remaining = Rules.remainingMix(state);
      const phases = {
        intro: "请入座",
        pour: "正在倒酒", shuffle: "正在洗杯", ready: "你的回合", enemy: "绯夜的回合",
        freeze: "屏息", resolve: "饮用结算", skip: "魅惑生效", swap: "正在换杯",
        ending: "酒局结束", "ending-choice": "最后的抉择", ended: "酒局结束",
      };
      const enemyBeats = { inspect: "绯夜在思考", item: "绯夜拿起道具", itemResult: "道具生效", choose: "绯夜已选杯", raise: "绯夜举杯" };
      if (enemyCue) game.dataset.enemyBeat = enemyCue.step;
      else delete game.dataset.enemyBeat;
      game.toggleAttribute("data-observing", Boolean(enemyCue?.observing));
      game.dataset.phase = state.phase;
      game.style.setProperty("--daze", progress);
      game.toggleAttribute("data-intoxicated", progress > 0);
      refs.intoxication.style.setProperty("--daze", progress);
      refs.intoxication.toggleAttribute("data-intoxicated", progress > 0);
      const unsteady = hp > 0 && hp <= CONFIG.lowHp;
      const drift = ready && unsteady;
      game.toggleAttribute("data-unsteady", unsteady);
      game.toggleAttribute("data-drift-active", drift);
      if (!drift) clearDrift();
      baseMood = mood;
      enemyExpression = enemyCue?.expression;
      syncPortrait();
      paintHealth(state, "player", hp === 0 ? "醉倒" : hp <= CONFIG.lowHp ? "微醺暴走" : hp < CONFIG.maxHp ? "酒意上涌" : "清醒");
      paintHealth(state, "demon", MOODS[mood].label);
      for (const side of ["player", "demon"]) {
        refs[side + "-status"].toggleAttribute("data-enemy-target", enemyCue?.target === side);
      }
      write(refs.round, "第 " + number(state.round) + " 局");
      write(refs.turn, (state.phase === "enemy" && enemyBeats[enemyCue?.step]) || phases[state.phase]);
      write(refs.spirits, state.mix.spirit);
      write(refs.waters, state.mix.water);
      write(refs["remaining-spirits"], remaining.spirit);
      write(refs["remaining-waters"], remaining.water);
      write(refs["pour-live"], state.round ? "剩余 " + remaining.spirit + " 杯烈酒，" + remaining.water + " 杯气泡水" : "");
      paintCups(state, ready, aim, lostReadings);
      paintItems(state, ready);
      refs["drink-self"].disabled = !mayDrink;
      refs["drink-demon"].disabled = !mayDrink;
      refs["rules-open"].disabled = state.phase === "freeze" || Boolean(state.winner);
      refs.cheat.disabled = !canSwap;
      refs.cheat.setAttribute("aria-pressed", String(state.swapMode));
      write(refs["cheat-state"], state.cheated ? "本轮已使用" : hp > CONFIG.lowHp ? "清醒值 ≤ 2 解锁" : state.swapMode ? "点击取消" : canSwap ? "本轮可用" : remaining.spirit + remaining.water < 2 ? "需要两杯未开" : "等待你的回合");
      write(refs.selection, state.swapMode
        ? (state.swapFirst === null ? "选第一杯" : "选第二杯")
        : state.selected === null ? "选一杯酒" : "已选 " + number(state.selected + 1) + " 号杯");
      const hasReadings = state.swapMode && state.cups.some(cup => !cup.open && state.sides.demon.seen.has(cup.id));
      const swapHint = hasReadings ? "换掉有眼印的杯子，打乱她的记忆" : "选择两杯未开启的酒";
      write(refs["action-hint"], state.swapMode ? swapHint : notice || "按住按钮 1.2 秒干杯");
    }

    function animateMove(before, after, duration) {
      if (pauseMotion.matches) return;
      const positions = slots.map(slot => slot.offsetLeft);
      after.forEach((cup, index) => {
        const previous = before.indexOf(cup.id);
        const distance = positions[previous] - positions[index];
        if (!distance) return;
        const arch = previous < index ? -29 : 12;
        slots[index].querySelector(".cup-art").animate([
          { transform: "translateX(" + distance + "px)" },
          { transform: "translate(" + distance * .46 + "px," + arch + "px)", offset: .53 },
          { transform: "translate(0, 0)" },
        ], { duration, easing: "cubic-bezier(.28,.03,.26,1)" });
      });
    }

    function line(text, speaker = "绯夜") {
      write(refs.speaker, speaker);
      write(refs.line, speaker === "绯夜" ? "「" + text + "」" : text);
    }

    function impact(type) {
      clearTimeout(resetEffect);
      refs.feedback.dataset.effect = type;
      game.toggleAttribute("data-hit", type === "spirit");
      if (type === "spirit" && !pauseMotion.matches) {
        const drops = Array.from({ length: 22 }, (_, index) => {
          const fromLeft = index % 2 === 0;
          const drop = document.createElement("i");
          drop.style.setProperty("--x", (fromLeft ? index * 7 % 17 : 82 + index * 11 % 17) + "%");
          drop.style.setProperty("--y", (index * 37 % 99) + "%");
          drop.style.setProperty("--size", (3 + index * 13 % 14) + "px");
          drop.style.setProperty("--spin", (index * 67 % 360) + "deg");
          drop.style.setProperty("--throw-x", (fromLeft ? 1 : -1) * (10 + index * 11 % 44) + "px");
          drop.style.setProperty("--throw-y", (index * 29 % 59 - 11) + "px");
          drop.style.setProperty("--splash-delay", (index * 13 % 53) + "ms");
          return drop;
        });
        refs.splash.replaceChildren(...drops);
      }
      resetEffect = setTimeout(() => {
        delete refs.feedback.dataset.effect;
        game.removeAttribute("data-hit");
        refs.splash.replaceChildren();
      }, 610);
    }

    function advanceShot(fraction) {
      const ease = value => value * value * (3 - 2 * value);
      const lift = Math.max(0, (fraction - .08) / .92);
      game.style.setProperty("--charge", ease(fraction));
      game.style.setProperty("--reach", ease(lift));
    }

    function showEntry(beat) {
      if (beat) game.dataset.intro = beat;
      else delete game.dataset.intro;
      refs["entry-invite"].hidden = beat !== "door";
      refs["intro-skip"].hidden = !beat || beat === "door";
      if (beat === "approach") {
        requestPortrait("blink");
        requestHand();
        refs.gesture.dataset.target = "entry";
        refs.gesture.dataset.liquid = "empty";
        refs.gesture.removeAttribute("data-lit");
      }
      game.toggleAttribute("data-gesture", beat === "serve");
      game.style.setProperty("--reach", beat === "serve" ? 1 : 0);
      endBlink();
      refreshPortrait();
    }

    function openingDeal(visible) {
      game.toggleAttribute("data-opening-deal", visible);
    }

    function prepareGesture(target, liquid, boosted) {
      requestHand();
      clearTimeout(resetShot);
      clearDrift();
      endBlink();
      refs.gesture.dataset.target = target;
      refs.gesture.dataset.liquid = liquid;
      refs.gesture.toggleAttribute("data-lit", boosted);
      game.setAttribute("data-gesture", "");
    }

    function startShot(target, liquid, boosted) {
      prepareGesture(target, liquid, boosted);
      game.dataset.charging = target;
      game.dataset.shot = "charge";
      advanceShot(0);
      syncPortrait();
    }

    function raiseEnemyCup(target, liquid, boosted) {
      prepareGesture(target, liquid, boosted);
      game.dataset.shot = "enemy-rise";
      game.style.setProperty("--charge", .52);
      game.style.setProperty("--reach", 1);
    }

    function freezeShot(fullCharge) {
      if (fullCharge) advanceShot(1);
      game.dataset.shot = "freeze";
    }

    function burstShot(liquid) {
      refs.gesture.dataset.liquid = liquid;
      game.dataset.shot = "burst";
      syncPortrait();
    }

    function returnShot() {
      game.dataset.shot = "return";
      delete game.dataset.charging;
      advanceShot(0);
      syncPortrait();
      resetShot = setTimeout(() => {
        game.removeAttribute("data-gesture");
        delete game.dataset.shot;
      }, 490);
    }

    function stopLipSync() {
      cancelAnimationFrame(lipFrame);
      game.removeAttribute("data-speaking");
      game.style.removeProperty("--lip");
    }

    function syncLips(notes, start) {
      stopLipSync();
      if (pauseMotion.matches) return;
      let index = 0;
      game.setAttribute("data-speaking", "");
      function frame(at) {
        const elapsed = (at - start) / 1000;
        while (notes[index] && elapsed >= notes[index].offset + notes[index].length) index++;
        const note = notes[index];
        if (!note) {
          stopLipSync();
          return;
        }
        const progress = Math.max(0, (elapsed - note.offset) / note.length);
        const opening = Math.sin(progress * Math.PI) * note.volume * 4.9;
        game.style.setProperty("--lip", opening.toFixed(3));
        lipFrame = requestAnimationFrame(frame);
      }
      lipFrame = requestAnimationFrame(frame);
    }

    function showEnding(name, beat) {
      if (name) {
        game.dataset.ending = name;
        game.dataset.endingBeat = beat;
      } else {
        delete game.dataset.ending;
        delete game.dataset.endingBeat;
        stopLipSync();
        clearTimeout(resetShot);
        game.removeAttribute("data-gesture");
        delete game.dataset.shot;
        delete game.dataset.charging;
        advanceShot(0);
      }
      endingMood = ENDINGS[name]?.mood;
      endBlink();
      syncPortrait();
      refs.console.hidden = Boolean(name);
      refs["ending-title"].hidden = !name || name === "betrayal";
      write(refs["ending-title"], ENDINGS[name]?.title ?? "");
      refs["ending-choices"].hidden = beat !== "choice";
      if (beat === "choice") refs["ending-leave"].focus({ preventScroll: true });
      if (["pour", "blackout", "depart"].includes(beat)) refs["ending-veil"].dataset.fade = beat;
      else delete refs["ending-veil"].dataset.fade;
    }

    function raiseEndingCup() {
      prepareGesture("ending", "hidden", true);
      // 先取到底部起始位置，再沿用原来的端杯行程抬升。
      game.style.setProperty("--reach", 0);
      void refs.gesture.offsetWidth;
      game.style.setProperty("--reach", 1);
    }

    function showResult(ending, round) {
      refs.result.dataset.ending = ending;
      write(refs["result-title"], ENDINGS[ending].title);
      write(refs["result-round"], "第 " + number(round) + " 局");
      write(refs["result-line"], ENDINGS[ending].caption);
      refs.result.showModal();
    }

    return {
      refs, glasses, items, paint, healthCue, line, showEntry, openingDeal,
      startShot, raiseEnemyCup, advanceShot, freezeShot, burstShot, returnShot, impact, animateMove,
      showEnding, raiseEndingCup, syncLips, showResult,
    };
  })();

  const audio = createAudio();
  const refs = View.refs;
  let state;
  let aim = null;
  let enemyCue = null;
  let notice = "";
  let caught = false;
  let lostReadings = [];
  let entering = false;
  let muted = false;
  let hold = null;
  let frame = 0;

  // 阶段计时器只允许一个待执行推进。查看规则时保留阶段及剩余时间。
  const Clock = (() => {
    let job;
    let timer;
    let end;
    let remaining;
    let paused = false;
    function schedule() {
      if (paused || !job) return;
      end = performance.now() + remaining;
      timer = setTimeout(() => {
        const run = job;
        job = null;
        run();
      }, remaining);
    }
    function wait(delay, next) {
      clearTimeout(timer);
      job = next;
      remaining = delay;
      schedule();
    }
    function pause() {
      if (paused) return;
      if (job) remaining = Math.max(0, end - performance.now());
      paused = true;
      clearTimeout(timer);
    }
    function resume() {
      if (!paused) return;
      paused = false;
      schedule();
    }
    return { wait, pause, resume };
  })();

  function mood() {
    const demon = state.sides.demon.hp;
    if (demon <= CONFIG.lowHp) return "drunk";
    if (caught || state.sides.player.hp <= CONFIG.lowHp) return "yandere";
    if (demon <= CONFIG.tipsyHp) return "tipsy";
    return "normal";
  }

  function render() {
    View.paint(state, { mood: mood(), aim, notice, enemyCue, lostReadings });
    audio.setDaze(state.winner ? 0 : (CONFIG.maxHp - state.sides.player.hp) / CONFIG.maxHp);
  }

  function showLine(text, { speaker = "绯夜", style = mood(), delay = 0 } = {}) {
    View.line(text, speaker);
    if (speaker === "绯夜" && !document.hidden) audio.speak(dialogueNotes(text, style), delay);
    else audio.stopSpeech();
  }

  function say(event, delay = 0) {
    const delivery = { opening: "normal", lowPlayer: "yandere", cheat: "yandere", cheatSlip: "yandere", tipsy: "tipsy", drunk: "drunk" };
    showLine(dialogueFor(event), { style: delivery[event] ?? mood(), delay });
  }

  function phase(next) {
    state.phase = next;
    render();
  }

  function speakEnding(ending, done, tail = CONFIG.endingTiming.afterLine) {
    const { line, mood, delivery } = ENDINGS[ending];
    const notes = dialogueNotes(line, mood, delivery);
    const start = performance.now();
    View.line(line);
    View.syncLips(notes, start);
    if (!document.hidden) audio.speak(notes);
    const last = notes.at(-1);
    Clock.wait((last.offset + last.length) * 1000 + tail, done);
  }

  function finishEnding(ending) {
    phase("ended");
    View.showResult(ending, state.round);
  }

  function beginEnding(cinematic) {
    const victory = state.winner === "player";
    const ending = victory ? "victory" : "night";
    const timing = CONFIG.endingTiming;
    enemyCue = null;
    audio.stopSpeech();
    audio.setMusicMode(victory ? "off" : "muffled");
    View.line("", "");
    View.showEnding(ending, "closeup");
    phase("ending");

    function beginLine() {
      if (victory) {
        speakEnding(ending, () => {
          phase("ending-choice");
          View.showEnding(ending, "choice");
        });
        return;
      }
      speakEnding(ending, () => {
        View.showEnding(ending, "pour");
        View.raiseEndingCup();
        audio.play("endingFlame");
        Clock.wait(timing.raise, () => {
          View.showEnding(ending, "blackout");
          audio.setMusicMode("off");
          Clock.wait(timing.blackout, () => finishEnding(ending));
        });
      }, 0);
    }

    if (cinematic) {
      Clock.wait(CONFIG.timing.glass, () => {
        View.returnShot();
        audio.play("glass");
        Clock.wait(timing.settle - CONFIG.timing.glass, beginLine);
      });
    } else Clock.wait(timing.settle, beginLine);
  }

  function chooseEnding(ending) {
    if (state.phase !== "ending-choice") return;
    const timing = CONFIG.endingTiming;
    phase("ending");
    View.line("", "");
    if (ending === "betrayal") {
      View.showEnding(ending, "depart");
      audio.play("depart");
      Clock.wait(timing.shatter, () => {
        audio.play("shatter");
        Clock.wait(timing.depart - timing.shatter, () => finishEnding(ending));
      });
    } else {
      View.showEnding(ending, "ignite");
      View.raiseEndingCup();
      audio.setMusicMode("climax");
      audio.play("endingFlame");
      Clock.wait(timing.flare, () => speakEnding(ending, () => finishEnding(ending), 630));
    }
  }

  function newRound(turn, fromEntrance = false) {
    notice = "";
    aim = null;
    enemyCue = null;
    caught = false;
    lostReadings = [];
    Rules.startRound(state, turn);
    if (fromEntrance) showLine("有一杯能让你清醒。亲爱的，你想清醒吗？");
    else say(state.round === 1 ? "opening" : "round");
    View.openingDeal(fromEntrance);
    phase("pour");
    Clock.wait(fromEntrance ? CONFIG.firstPourMs : CONFIG.timing.pour, () => {
      const order = state.cups.map(cup => cup.id);
      Rules.shuffle(state);
      if (state.cups.every((cup, index) => cup.id === order[index])) {
        state.cups.push(state.cups.shift());
      }
      View.openingDeal(false);
      phase("shuffle");
      if (!fromEntrance) say("shuffle");
      audio.play("shuffle");
      View.animateMove(order, state.cups, CONFIG.timing.shuffle - 65);
      Clock.wait(CONFIG.timing.shuffle, () => {
        enterTurn(turn);
        if (fromEntrance) audio.requestMatchMusic();
        if (fromEntrance && Rules.active(state, "player") && document.activeElement === document.body) {
          View.glasses.querySelector(".cup:enabled")?.focus({ preventScroll: true });
        }
      });
    });
  }

  function finishEntrance() {
    if (state.phase !== "intro") return;
    entering = false;
    View.showEntry(null);
    newRound("player", true);
  }

  function sitDown() {
    if (state.phase !== "intro" || entering) return;
    entering = true;
    audio.unlock();
    if (pauseMotion.matches) {
      finishEntrance();
      return;
    }
    View.showEntry("approach");
    View.line("你的位子在这儿。");
    refs["intro-skip"].focus({ preventScroll: true });
    // 入座、落杯与睁眼走同一个可暂停时钟，跳过时直接替换剩余节点。
    const beats = [
      [80, () => audio.play("entryChair")],
      [240, () => audio.play("entryVoice")],
      [500, () => View.showEntry("serve")],
      [870, () => { View.showEntry("clink"); audio.play("entryGlass"); }],
      [130, () => View.showEntry("eyes")],
      [1780, finishEntrance],
    ];
    let next = 0;
    function scheduleBeat() {
      const [delay, play] = beats[next++];
      Clock.wait(delay, () => {
        play();
        if (next < beats.length) scheduleBeat();
      });
    }
    scheduleBeat();
  }

  function enterTurn(side) {
    enemyCue = null;
    aim = null;
    if (state.cups.every(cup => cup.open)) {
      newRound(side);
      return;
    }
    state.turn = side;
    if (state.sides[side].skip) {
      state.sides[side].skip = false;
      say(side === "player" ? "skipPlayer" : "skipDemon");
      notice = side === "player" ? "你被跳过一次行动" : "绯夜被跳过一次行动";
      phase("skip");
      Clock.wait(CONFIG.timing.skip, () => enterTurn(other(side)));
      return;
    }
    if (side === "player") {
      phase("ready");
    } else {
      enemyCue = { step: "inspect", expression: "think" };
      notice = "绯夜正端详桌上的酒杯";
      say("enemy");
      phase("enemy");
      Clock.wait(CONFIG.enemyTiming.inspect, () => enemyStep(2));
    }
  }

  function describeItem(use, side) {
    const { kind, type, index } = use;
    const target = index === undefined || index === null ? "" : " " + number(index + 1) + " 号杯";
    const demon = side === "demon";
    if (kind === "sniff") return demon ? "闻了" + target + "，目光停在杯沿。" : target + "里是" + LIQUIDS[type].name + "。";
    if (kind === "boost") return (demon ? "点燃了" : "你点燃了") + target + "。";
    if (kind === "coffee") return (demon ? "" : "你") + "喝下黑咖啡，恢复 1 点清醒值。";
    return demon ? "看着我呀。你下次伸手之前，再看一会儿。" : "你岔开了话题，绯夜将跳过下一次行动。";
  }

  function enemyStep(itemsLeft) {
    const item = itemsLeft > 0 ? Opponent.item(state) : null;
    if (item) {
      const target = item.kind === "coffee" ? "demon" : item.kind === "charm" ? "player" : null;
      enemyCue = { step: "item", expression: "think", target };
      aim = item.index ?? null;
      notice = "绯夜拿起" + ITEMS[item.kind].name;
      showLine(notice + "。", { speaker: "吧台" });
      render();
      // 道具预告和实际生效分开，避免回血与饮用扣血挤在同一拍。
      Clock.wait(CONFIG.enemyTiming.itemWindup, () => {
        const used = Rules.use(state, "demon", item.slot, item.index);
        if (!used) {
          enemyStep(itemsLeft - 1);
          return;
        }
        const observing = used.kind === "sniff";
        enemyCue = { step: "itemResult", target, observing, expression: observing ? "think" : null };
        notice = observing ? "绯夜记住了 " + number(used.index + 1) + " 号杯"
          : item.kind === "coffee" ? "绯夜 · 清醒值 +1" : ITEMS[item.kind].name + "生效";
        const description = describeItem(used, "demon");
        if (item.kind === "charm") showLine(description, { style: "yandere", delay: 120 });
        else showLine("绯夜" + description, { speaker: "吧台" });
        audio.play("item");
        render();
        if (item.kind === "coffee") View.healthCue("demon", 1);
        Clock.wait(CONFIG.enemyTiming.itemResult, () => enemyStep(itemsLeft - 1));
      });
      return;
    }
    const choice = Opponent.drink(state);
    if (!choice) {
      newRound("player");
      return;
    }
    const mix = Rules.remainingMix(state);
    const remaining = mix.spirit + mix.water;
    // 只按公开牌面判断这杯是否值得停顿，避免节奏提前暴露酒杯内容。
    const decisive = remaining === 1 || (mix.spirit > 0 && state.sides[choice.to].hp <= choice.damage);
    enemyCue = { step: "choose", target: choice.to };
    aim = choice.index;
    const gambling = choice.to === "demon" && choice.chance > 0 && choice.chance < 1;
    const action = choice.to === "player" ? "递给你" : gambling ? "自己喝，赌是气泡水" : "她自己喝";
    notice = "绯夜选中 " + number(aim + 1) + " 号杯 · " + action;
    const reaction = gambling ? "enemyGamble"
      : remaining === 1 ? "enemyLast" : decisive ? "enemyDecisive" : choice.to === "player" ? "enemyOffer" : "enemySelf";
    say(reaction);
    render();
    Clock.wait(CONFIG.enemyTiming.choose + (decisive ? CONFIG.enemyTiming.decisive : 0), () => {
      const cup = state.cups[choice.index];
      const known = state.sides.player.seen.has(cup.id);
      enemyCue = { step: "raise", expression: decisive ? "yandere" : null, target: choice.to };
      View.raiseEnemyCup(choice.to, known ? cup.type : "hidden", choice.boosted);
      audio.play(decisive ? "heart" : "entryGlass", .6);
      render();
      Clock.wait(CONFIG.enemyTiming.raise, () => commitDrink("demon", choice.to, choice.index));
    });
  }

  function executeDrink(from, to, index) {
    const cinematic = state.phase === "freeze";
    const result = Rules.drink(state, from, to, index);
    if (!result) return;
    const resolveMs = from === "demon" ? CONFIG.enemyTiming.result : CONFIG.timing.drink;
    if (from === "demon") enemyCue = { step: "result", target: to };
    aim = null;
    caught = false;
    const who = to === "player" ? "你" : "绯夜";
    const info = who + "喝到" + LIQUIDS[result.type].short;
    notice = info + (result.damage ? " · 清醒值 −" + result.damage
      : result.extra ? " · " + who + "可继续行动" : " · 清醒值不变");
    // 字幕立即更新，短音等落杯声或饮用音效的重音过去再开始。
    const speechDelay = cinematic ? CONFIG.timing.glass + 215 : 320;
    if (result.damage > 0 && !state.winner) audio.startMusic(speechDelay);
    if (result.type === "water") {
      say(from === "demon" && result.extra ? "enemySelfWater" : "water", speechDelay);
    } else if (!state.winner && to === "player") {
      say(state.sides.player.hp <= CONFIG.lowHp ? "lowPlayer" : "playerSpirit", speechDelay);
    } else if (!state.winner) {
      const hp = state.sides.demon.hp;
      say(hp <= CONFIG.lowHp ? "drunk" : hp <= CONFIG.tipsyHp ? "tipsy" : "demonSpirit", speechDelay);
    }
    phase("resolve");
    if (result.damage) View.healthCue(to, -result.damage);
    if (cinematic) View.burstShot(result.type);
    View.impact(result.type);
    audio.play(result.type);
    if (state.winner) {
      beginEnding(cinematic);
      return;
    }
    const advanceTurn = () => enterTurn(result.next);
    if (cinematic) {
      Clock.wait(CONFIG.timing.glass, () => {
        View.returnShot();
        audio.play("glass");
        Clock.wait(resolveMs - CONFIG.timing.glass, advanceTurn);
      });
    } else {
      Clock.wait(resolveMs, advanceTurn);
    }
  }

  function pickCup(index) {
    if (hold || !Rules.active(state, "player") || !Rules.unopened(state, index)) return;
    if (!state.swapMode) {
      state.selected = index;
      notice = "";
      audio.play("tap");
      render();
      return;
    }
    if (state.swapFirst === null || state.swapFirst === index) {
      state.swapFirst = state.swapFirst === null ? index : null;
      audio.play("tap");
      render();
      return;
    }
    const first = state.swapFirst;
    const order = state.cups.map(cup => cup.id);
    const erased = Rules.swap(state, first, index);
    if (!erased) return;
    lostReadings = erased;
    caught = true;
    notice = erased.length ? "已换杯 · 绯夜丢掉 " + erased.length + " 杯线索"
      : "已对调 " + number(first + 1) + " 与 " + number(index + 1) + " 号杯";
    say(erased.length ? "cheatSlip" : "cheat");
    phase("swap");
    View.animateMove(order, state.cups, CONFIG.timing.swap);
    audio.play("shuffle");
    Clock.wait(CONFIG.timing.swap, () => {
      lostReadings = [];
      phase("ready");
    });
  }

  function playerItem(slot) {
    if (hold || state.swapMode) return;
    const used = Rules.use(state, "player", slot, state.selected);
    if (!used) return;
    notice = ITEMS[used.kind].name;
    showLine(describeItem(used, "player"), { speaker: "吧台" });
    audio.play("item");
    render();
    if (used.kind === "coffee") View.healthCue("player", 1);
  }

  function takeHold() {
    const shot = hold;
    const { button, pointer } = shot;
    hold = null;
    cancelAnimationFrame(frame);
    if (pointer !== undefined && button.hasPointerCapture(pointer)) button.releasePointerCapture(pointer);
    return shot;
  }

  function cancelHold() {
    if (!hold) return;
    takeHold();
    audio.stopHeart();
    View.returnShot();
  }

  function commitDrink(from, to, index) {
    // 顿帧开始后杯子已经提交，双方都在停顿结束时统一结算。
    audio.setEffectsSilenced(true);
    View.freezeShot(from === "player");
    if (from === "player") notice = "屏息……";
    phase("freeze");
    Clock.wait(CONFIG.timing.freeze, () => {
      audio.setEffectsSilenced(false);
      executeDrink(from, to, index);
    });
  }

  function commitHold() {
    const { to, index } = takeHold();
    commitDrink("player", to, index);
  }

  function tickHold(now) {
    if (!hold) return;
    const fraction = Math.min(1, (now - hold.start) / CONFIG.holdMs);
    if (fraction >= 1) {
      commitHold();
      return;
    }
    View.advanceShot(fraction);
    if (now >= hold.heartbeat) {
      audio.play("heart", fraction);
      hold.heartbeat = now + (465 - 270 * fraction);
    }
    frame = requestAnimationFrame(tickHold);
  }

  function startHold(button, to, input) {
    if (hold || button.disabled || refs.rules.open || !Rules.active(state, "player")) return;
    const cup = Rules.unopened(state, state.selected);
    if (!cup || state.swapMode) return;
    const start = performance.now();
    audio.stopSpeech();
    audio.unlock();
    hold = { button, to, index: state.selected, start, heartbeat: start, ...input };
    const liquid = state.sides.player.seen.has(cup.id) ? cup.type : "hidden";
    View.startShot(to, liquid, cup.boosted);
    frame = requestAnimationFrame(tickHold);
  }

  function bindDrink(button, target) {
    button.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary || hold || button.disabled) return;
      event.preventDefault();
      button.focus({ preventScroll: true });
      button.setPointerCapture(event.pointerId);
      startHold(button, target, { pointer: event.pointerId });
    });
    for (const signal of ["pointerup", "pointercancel", "lostpointercapture"]) {
      button.addEventListener(signal, event => {
        if (hold?.pointer === event.pointerId) cancelHold();
      });
    }
    button.addEventListener("contextmenu", event => event.preventDefault());
    button.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) startHold(button, target, { key: event.key });
    });
    button.addEventListener("keyup", event => {
      if (hold?.button === button && hold.key === event.key) {
        event.preventDefault();
        cancelHold();
      }
    });
    button.addEventListener("blur", () => { if (hold?.button === button) cancelHold(); });
  }

  View.glasses.addEventListener("click", event => {
    const button = event.target.closest("button[data-slot]");
    if (button) pickCup(Number(button.dataset.slot));
  });
  View.items.addEventListener("click", event => {
    const button = event.target.closest("button[data-item]");
    if (button) playerItem(Number(button.dataset.item));
  });
  refs.cheat.addEventListener("click", () => {
    if (hold || !Rules.canSwap(state)) return;
    state.swapMode = !state.swapMode;
    state.swapFirst = null;
    render();
  });
  bindDrink(refs["drink-self"], "player");
  bindDrink(refs["drink-demon"], "demon");

  window.addEventListener("blur", cancelHold);
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (entering && !refs.rules.open) finishEntrance();
    else if (hold) cancelHold();
    else if (state.swapMode && !refs.rules.open) {
      state.swapMode = false;
      state.swapFirst = null;
      render();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    cancelHold();
    audio.stopSpeech();
  });
  document.addEventListener("pointerdown", audio.unlock, { once: true, capture: true });
  document.addEventListener("keydown", audio.unlock, { once: true, capture: true });

  refs["intro-start"].addEventListener("click", sitDown);
  refs["intro-skip"].addEventListener("click", finishEntrance);
  refs.sound.setAttribute("aria-label", "音效");
  refs.sound.addEventListener("click", () => {
    muted = !muted;
    audio.setMuted(muted);
    refs.sound.setAttribute("aria-pressed", String(!muted));
    refs.sound.querySelector("use").setAttribute("href", muted ? "#i-muted" : "#i-sound");
  });

  refs["rules-open"].addEventListener("click", () => {
    if (state.phase === "freeze" || state.winner) return;
    cancelHold();
    audio.stopSpeech();
    Clock.pause();
    refs.rules.showModal();
  });
  refs.rules.addEventListener("close", Clock.resume);
  refs["ending-leave"].addEventListener("click", () => chooseEnding("betrayal"));
  refs["ending-ignite"].addEventListener("click", () => chooseEnding("accomplice"));
  refs.result.addEventListener("cancel", event => event.preventDefault());
  refs.restart.addEventListener("click", () => {
    refs.result.close();
    begin();
  });

  function begin(withEntrance = false) {
    cancelHold();
    audio.stopSpeech();
    audio.setMusicMode("match");
    audio.setEffectsSilenced(false);
    state = Rules.newMatch();
    entering = false;
    View.showEnding(null);
    View.showEntry(withEntrance ? "door" : null);
    if (withEntrance) phase("intro");
    else newRound("player");
  }

  begin(true);
})();


