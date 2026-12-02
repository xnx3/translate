'use strict';

require('../helpers/module')(__filename, [
  {
    remark: '单个元素参数被规范为单元素数组后传给触发钩子',
    test: function () {
      const element = document.createElement('p');
      let received;
      // 使用公开钩子终止后续步骤，只验证 execute 自己负责的参数规范过程。
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(element);
      return Array.isArray(received.docs) && received.docs.length === 1 && received.docs[0] === element;
    }
  },
  {
    remark: '元素数组保留顺序和引用，不被复制或交换位置',
    test: function () {
      const docs = [document.createElement('p'), document.createElement('div')];
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(docs);
      return received.docs === docs && received.docs[0] === docs[0] && received.docs[1] === docs[1];
    }
  },
  {
    remark: 'NodeList 参数保持集合及节点顺序',
    test: function () {
      document.body.innerHTML = '<p>a</p><p>b</p>';
      const docs = document.querySelectorAll('p');
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(docs);
      return received.docs === docs && received.docs.length === 2 && received.docs[1].textContent === 'b';
    }
  },
  {
    remark: 'HTMLCollection 参数保持集合及节点顺序',
    test: function () {
      document.body.innerHTML = '<p>a</p><p>b</p>';
      const docs = document.getElementsByTagName('p');
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(docs);
      return received.docs === docs && received.docs.length === 2 && received.docs[0].textContent === 'a';
    }
  },
  {
    remark: '显式空数组表示空范围，不回退到整个页面',
    test: function () {
      const docs = [];
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(docs);
      return received.docs === docs && received.docs.length === 0;
    }
  },
  {
    remark: '单个 Attr 节点参数被放入单元素数组',
    test: function () {
      const element = document.createElement('p');
      element.title = '标题';
      const node = element.getAttributeNode('title');
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(node);
      return Array.isArray(received.docs) && received.docs.length === 1 && received.docs[0] === node;
    }
  },
  {
    remark: '单个 Document 参数被放入单元素数组',
    test: function () {
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(document);
      return Array.isArray(received.docs) && received.docs.length === 1 && received.docs[0] === document;
    }
  },
  {
    remark: '省略参数时使用 setDocuments 指定的范围',
    test: function () {
      const docs = [document.createElement('p')];
      translate.setDocuments(docs);
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute();
      return received.docs.length === 1 && received.docs[0] === docs[0];
    }
  },
  {
    remark: 'null 参数与省略参数一样使用预设范围',
    test: function () {
      const element = document.createElement('p');
      translate.setDocuments([element]);
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(null);
      return received.docs.length === 1 && received.docs[0] === element;
    }
  },
  {
    remark: '显式传入范围优先于 setDocuments 的预设范围',
    test: function () {
      const preset = document.createElement('p');
      const explicit = document.createElement('div');
      translate.setDocuments([preset]);
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute(explicit);
      return received.docs.length === 1 && received.docs[0] === explicit;
    }
  },
  {
    remark: '当前目标为空时先读取已保存语种，再触发 execute 钩子',
    test: function () {
      translate.to = null;
      translate.storage.set('to', 'english');
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute([]);
      return translate.to === 'english' && received.to === 'english';
    }
  },
  {
    remark: '当前目标为空字符串时也能恢复已保存语种',
    test: function () {
      translate.to = '';
      translate.storage.set('to', 'spanish');
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute([]);
      return translate.to === 'spanish' && received.to === 'spanish';
    }
  },
  {
    remark: '已有目标语种优先于上次缓存的语种',
    test: function () {
      translate.to = 'english';
      translate.storage.set('to', 'spanish');
      let received;
      translate.lifecycle.execute.trigger.push(function (data) { received = data; return false; });
      translate.execute([]);
      return translate.to === 'english' && received.to === 'english' && translate.storage.get('to') === 'spanish';
    }
  },
  {
    remark: '钩子阻止执行时不扫描 DOM、不启动网络，仍通知 finally',
    test: function () {
      document.body.textContent = '你好世界';
      const node = document.body.firstChild;
      let finalData;
      let starts = 0;
      translate.lifecycle.execute.trigger.push(function () { return false; });
      translate.lifecycle.execute.start.push(function () { starts++; });
      translate.lifecycle.execute.finally.push(function (data) { finalData = data; });
      const result = translate.execute(document.body);
      return result === undefined && starts === 0 && finalData.state === 2 && node.nodeValue === '你好世界' &&
        translate.node.get(node) == null && Object.keys(translate.request.data).length === 0;
    }
  },
  {
    remark: '连续触发即使被钩子阻止，也分别递增触发次数并生成唯一 uuid',
    test: function () {
      const received = [];
      const before = translate.executeTriggerNumber;
      const completed = translate.executeNumber;
      translate.lifecycle.execute.trigger.push(function (data) { received.push(data); return false; });
      translate.execute([]);
      translate.execute([]);
      return translate.executeTriggerNumber === before + 2 && received[0].executeTriggerNumber === before + 1 &&
        received[1].executeTriggerNumber === before + 2 && typeof received[0].uuid === 'string' && received[0].uuid.length > 0 &&
        received[0].uuid !== received[1].uuid && translate.executeNumber === completed;
    }
  },
  {
    remark: '忙碌状态接收数组参数时进入等待队列，不扫描本次节点',
    test: function () {
      translate.to = 'english';
      translate.state = 20;
      const docs = [document.createElement('p')];
      let finalData;
      translate.lifecycle.execute.finally.push(function (data) { finalData = data; });
      translate.execute(docs);
      clearInterval(translate.waitingExecute.intervalId);
      return translate.waitingExecute.queue.length === 1 && translate.waitingExecute.queue[0] === docs &&
        finalData.state === 4 && translate.state === 20 && translate.node.get(docs[0]) == null;
    }
  },
  {
    remark: '忙碌状态也应接受单个元素参数并加入等待队列',
    test: function () {
      translate.to = 'english';
      translate.state = 20;
      const element = document.createElement('p');
      // 单元素是 execute 已支持的参数形态，排队不能因日志调用 slice 而抛错。
      translate.execute(element);
      clearInterval(translate.waitingExecute.intervalId);
      return translate.waitingExecute.queue.length === 1 && translate.waitingExecute.queue[0] === element;
    }
  },
  {
    remark: '忙碌状态也应接受真实 NodeList 参数并加入等待队列',
    test: function () {
      translate.to = 'english';
      translate.state = 20;
      document.body.innerHTML = '<p>你好世界</p>';
      const docs = document.querySelectorAll('p');
      translate.execute(docs);
      clearInterval(translate.waitingExecute.intervalId);
      return translate.waitingExecute.queue.length === 1 && translate.waitingExecute.queue[0] === docs;
    }
  },
  {
    remark: '没有目标语种且未启用自动识别时结束本轮，不扫描或改变原文',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.to = null;
      translate.autoDiscriminateLocalLanguage = false;
      translate.storage.set('to', '');
      document.body.textContent = '你好世界';
      const node = document.body.firstChild;
      let finalData;
      translate.lifecycle.execute.finally.push(function (data) { finalData = data; });
      translate.execute([document.body]);
      return finalData.state === 6 && translate.state === 0 && node.nodeValue === '你好世界' && translate.node.get(node) == null;
    }
  },
  {
    remark: '目标等于本地语种且未允许本地翻译时不继续扫描',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'chinese_simplified';
      translate.language.translateLocal = false;
      document.body.textContent = 'Hello';
      let finalData;
      translate.lifecycle.execute.finally.push(function (data) { finalData = data; });
      translate.execute([document.body]);
      return finalData.state === 8 && translate.state === 0 && document.body.textContent === 'Hello' && translate.node.data.size === 0;
    }
  },
  {
    remark: '空范围也能结束本轮并通知渲染完成，不翻译页面其他内容',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      document.body.textContent = '你好世界';
      let finishes = 0;
      let finalData;
      translate.lifecycle.execute.renderFinish.push(function () { finishes++; });
      translate.lifecycle.execute.finally.push(function (data) { finalData = data; });
      const before = translate.executeNumber;
      translate.execute([]);
      return translate.state === 0 && finishes === 1 && finalData.state === 18 && translate.executeNumber === before + 1 && document.body.textContent === '你好世界';
    }
  },
  {
    remark: '空范围与非空源语种过滤同时使用时也不应访问尚未创建的批次',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.language.translateLanguagesRange = ['chinese_simplified'];
      translate.to = 'english';
      translate.execute([]);
      return translate.state === 0 && translate.executeNumber === 1;
    }
  },
  {
    remark: '禁用翻译接口时只警告未命中的词条，保留原文并完成生命周期',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.api.translate = '';
      translate.whole.enableAll();
      translate.offline.append('english', '你好=Hello');
      document.body.innerHTML = '<p>你好</p><p>你好世界</p><p>你好世界</p><p>动态内容</p><p>Already English</p>';
      const paragraphs = Array.from(document.querySelectorAll('p'));
      const logs = [];
      translate.log = message => logs.push(message);
      let finalData;
      translate.lifecycle.execute.finally.push(function (data) { finalData = data; });
      translate.execute(paragraphs);
      const warnings = logs.filter(message => typeof message === 'string' && message.includes('离线词典未命中'));
      return finalData.state === 16 && translate.state === 0 && translate.executeNumber === 1 &&
        JSON.stringify(paragraphs.map(element => element.textContent)) === '["Hello","你好世界","你好世界","动态内容","Already English"]' &&
        translate.node.get(paragraphs[1].firstChild).originalText === '你好世界' &&
        warnings.length === 1 && warnings[0].includes('警告：离线词典未命中（目标语种 english）') &&
        JSON.stringify(JSON.parse(warnings[0].split('\n')[1]).sort()) === '["你好世界","动态内容"]';
    }
  },
  {
    remark: '通过本地模拟接口翻译单个元素，旁侧元素保持原文',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      document.body.innerHTML = '<p id="selected">你好世界</p><p id="other">动态内容</p>';
      const selected = document.getElementById('selected');
      const text = selected.firstChild;
      const finished = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 4000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timeout); resolve(true); });
      });
      translate.execute(selected);
      const complete = await finished;
      return complete === true && selected.textContent === 'Hello world' && selected.firstChild === text &&
        document.getElementById('other').textContent === '动态内容' && translate.node.get(text).originalText === '你好世界' && translate.state === 0;
    }
  },
  {
    remark: '通过本地模拟接口翻译元素数组中的多个独立目标',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      document.body.innerHTML = '<p>你好世界</p><p>动态内容</p><aside>标题</aside>';
      const docs = Array.from(document.querySelectorAll('p'));
      const finished = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 4000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timeout); resolve(true); });
      });
      translate.execute(docs);
      return await finished === true && docs[0].textContent === 'Hello world' && docs[1].textContent === 'Dynamic content' &&
        document.querySelector('aside').textContent === '标题' && translate.state === 0;
    }
  },
  {
    remark: '通过本地模拟接口翻译真实 NodeList 集合',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'spanish';
      document.body.innerHTML = '<p>你好世界</p><p>动态内容</p>';
      const docs = document.querySelectorAll('p');
      const finished = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 4000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timeout); resolve(true); });
      });
      translate.execute(docs);
      return await finished === true && docs[0].textContent === 'Hola mundo' && docs[1].textContent === 'Contenido dinamico' && translate.state === 0;
    }
  },
  {
    remark: '不传参数时实际翻译 setDocuments 范围，其他 DOM 不受影响',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      document.body.innerHTML = '<p id="selected">你好世界</p><p id="other">动态内容</p>';
      translate.setDocuments([document.getElementById('selected')]);
      const finished = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 4000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timeout); resolve(true); });
      });
      translate.execute();
      return await finished === true && document.getElementById('selected').textContent === 'Hello world' && document.getElementById('other').textContent === '动态内容';
    }
  },
  {
    remark: '真实表单 title、placeholder 和按钮 value 可以一轮翻译并分别保留原文记录',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      document.body.innerHTML = '<input type="button" title="标题" placeholder="请输入" value="按钮">';
      const input = document.querySelector('input');
      const finished = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 4000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timeout); resolve(true); });
      });
      translate.execute(input);
      // 默认扫描静态 HTML value 时，历史记录在 value Attr；显式翻译实时 .value 的场景才记录在元素上。
      return await finished === true && input.title === 'Title' && input.placeholder === 'Please enter' && input.value === 'Button' &&
        translate.node.get(input.getAttributeNode('value')).originalText === '按钮' && translate.node.get(input.getAttributeNode('title')).originalText === '标题' &&
        translate.node.get(input.getAttributeNode('placeholder')).originalText === '请输入';
    }
  },
  {
    remark: '已缓存完整译文时直接渲染，不重复发起翻译网络请求',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.storage.set('hash_english_' + translate.util.hash('你好世界'), 'Hello world');
      const element = document.createElement('p');
      element.textContent = '你好世界';
      document.body.append(element);
      let networkCalls = 0;
      translate.lifecycle.execute.translateNetworkBefore.push(function () { networkCalls++; });
      translate.execute(element);
      return element.textContent === 'Hello world' && networkCalls === 0 && translate.state === 0 &&
        translate.node.get(element.firstChild).originalText === '你好世界';
    }
  },
  {
    remark: '同文本的两个 DOM 目标共用一个请求文本，并全部获得译文',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      document.body.innerHTML = '<p>你好世界</p><p>你好世界</p>';
      let request;
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { request = data; });
      const finished = new Promise(resolve => {
        const timeout = setTimeout(() => resolve(false), 4000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timeout); resolve(true); });
      });
      translate.execute([document.body]);
      return await finished === true && Array.from(document.querySelectorAll('p')).every(element => element.textContent === 'Hello world') &&
        request.texts.length === 1 && request.texts[0] === '你好世界' && request.nodes.length === 2;
    }
  },
  {
    remark: '直接传入单个 Text 节点保持当前不翻译的行为，不新增支持',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.storage.set('hash_english_' + translate.util.hash('你好世界'), 'Hello world');
      document.body.textContent = '你好世界';
      const node = document.body.firstChild;
      // Text.length 是字符数；当前入口把有 length 的参数当作集合，直接传 Text 不会扫描到该节点。
      // 即使译文已经缓存，也应保留现有行为；本项仅锁定兼容状态，不给运行库增加新的参数支持。
      translate.execute(node);
      return node.nodeValue === '你好世界' && translate.node.get(node) == null && translate.state === 0;
    }
  },
  {
    remark: 'Text 节点放入数组后按现有支持方式翻译，其他节点保持原文',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.storage.set('hash_english_' + translate.util.hash('你好世界'), 'Hello world');
      document.body.innerHTML = '<p>你好世界</p><p>动态内容</p>';
      const node = document.querySelector('p').firstChild;
      // 与直接传 Text 分开登记；使用已缓存译文验证真实扫描和渲染，避免网络耗时影响判断。
      translate.execute([node]);
      return node.nodeValue === 'Hello world' && translate.node.get(node).originalText === '你好世界' &&
        document.querySelectorAll('p')[1].textContent === '动态内容' && translate.state === 0;
    }
  },
  {
    remark: '翻译接口返回业务失败时保留原文并结束进度提示',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            this.readyState = 4; this.status = 200;
            this.responseText = '{"result":0,"info":"额度不足"}'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === element && element.firstChild === text &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '翻译接口返回 HTTP 503 时保留原文并结束进度提示',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            this.readyState = 4; this.status = 503;
            this.responseText = 'Unavailable'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === element && element.firstChild === text &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '翻译网络失败进入 readyState 4 且状态为零时保留原文并结束进度提示',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            this.readyState = 4; this.status = 0;
            this.responseText = ''; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === element && element.firstChild === text &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '业务失败前文本移到另一元素时恢复旧父元素且保留新父元素其他进度',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      const keep = document.createElement('span'); keep.textContent = '留在原处';
      element.append(text, keep); document.body.append(element);
      const target = document.createElement('div');
      // 新容器的样式代表另一请求；本次失败不能清理未由本请求添加的样式。
      target.className = 'translatejs-text-element-hidden translate_api_in_progress';
      document.body.append(target);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            target.append(text);
            this.readyState = 4; this.status = 200;
            this.responseText = '{"result":0,"info":"额度不足"}'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === target && element.firstChild === keep && keep.textContent === '留在原处' &&
        !['transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(keep).webkitTextFillColor) &&
        target.classList.contains('translatejs-text-element-hidden') && target.classList.contains('translate_api_in_progress') &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: 'HTTP 503 失败前文本移到片段时仍恢复旧父元素和留下的文字',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      const keep = document.createElement('span'); keep.textContent = '留在原处';
      element.append(text, keep); document.body.append(element);
      const target = document.createDocumentFragment();
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            target.append(text);
            this.readyState = 4; this.status = 503;
            this.responseText = 'Unavailable'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === target && element.firstChild === keep && keep.textContent === '留在原处' &&
        !['transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(keep).webkitTextFillColor) &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '网络状态零失败前文本移到另一元素时恢复旧父元素且不误清新父元素',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      const keep = document.createElement('span'); keep.textContent = '留在原处';
      element.append(text, keep); document.body.append(element);
      const target = document.createElement('div');
      // 新容器的样式代表另一请求；本次失败不能清理未由本请求添加的样式。
      target.className = 'translatejs-text-element-hidden translate_api_in_progress';
      document.body.append(target);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            target.append(text);
            this.readyState = 4; this.status = 0;
            this.responseText = ''; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === target && element.firstChild === keep && keep.textContent === '留在原处' &&
        !['transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(keep).webkitTextFillColor) &&
        target.classList.contains('translatejs-text-element-hidden') && target.classList.contains('translate_api_in_progress') &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: 'HTTP 200 返回 HTML 错误正文时应安全失败收尾并恢复原文显示',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            this.readyState = 4; this.status = 200;
            this.responseText = '<html>gateway error</html>'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === element && element.firstChild === text &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: 'HTTP 200 返回无法解析的 JSON 时应安全失败收尾并恢复原文显示',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            this.readyState = 4; this.status = 200;
            this.responseText = '{"result": invalid}'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === element && element.firstChild === text &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: 'HTTP 200 返回空正文时应安全失败收尾并恢复原文显示',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, beforeData, afterData, wasHidden = false;
      // 只替换浏览器传输层，post、send、execute 及其失败收尾均执行真实实现。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            this.readyState = 4; this.status = 200;
            this.responseText = ''; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) {
        beforeData = data;
        wasHidden = element.classList.contains('translatejs-text-element-hidden') &&
          element.classList.contains('translate_api_in_progress');
      });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; });
      const finished = new Promise(resolve => {
        // 这里只限制测试等待时间，不为产品新增请求超时规则；异常也不在此吞掉。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      return await finished === true && sent === 1 && wasHidden && beforeData.nodes[0] === text &&
        afterData.result === 0 && afterData.nodes[0] === text && translate.state === 0 &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        text.parentNode === element && element.firstChild === text &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '启用 SSE 后收到 HTTP 200 普通 HTML 错误正文时失败收尾，不重复发起 XHR',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = true;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let fetchCalls = 0, xhrCalls = 0, beforeData, afterData, afterCalls = 0;
      // 保留真实 post、SSE 解析及 execute 回调，只模拟 fetch 返回的普通错误正文。
      window.fetch = function () {
        fetchCalls++;
        return Promise.resolve(new Response('<html>gateway error</html>', { status: 200, headers: { 'content-type': 'text/html' } }));
      };
      // 已收到完整普通正文后不应降级重发；若误入 XHR，用计数和测试等待上限检出。
      window.XMLHttpRequest = class { open() {} setRequestHeader() {} send() { xhrCalls++; } };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { beforeData = data; });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; afterCalls++; });
      const finished = new Promise(resolve => {
        // 等待上限只防止测试挂起，不给产品新增超时规则，也不捕获浏览器异常。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      const wasHidden = element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress');
      return await finished === true && wasHidden && fetchCalls === 1 && xhrCalls === 0 && afterCalls === 1 &&
        beforeData.nodes[0] === text && afterData.nodes === beforeData.nodes && afterData.result === 0 &&
        afterData.from === 'chinese_simplified' && afterData.to === 'english' && translate.state === 0 &&
        element.firstChild === text && text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '启用 SSE 后收到 HTTP 200 普通损坏 JSON 正文时失败收尾，不重复发起 XHR',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = true;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let fetchCalls = 0, xhrCalls = 0, beforeData, afterData, afterCalls = 0;
      // 声明为 JSON 但正文不可解析，仍走真实 SSE 普通响应分支及其单参数回调。
      window.fetch = function () {
        fetchCalls++;
        return Promise.resolve(new Response('{"result": invalid}', { status: 200, headers: { 'content-type': 'application/json' } }));
      };
      window.XMLHttpRequest = class { open() {} setRequestHeader() {} send() { xhrCalls++; } };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { beforeData = data; });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; afterCalls++; });
      const finished = new Promise(resolve => {
        // 等待上限只属于测试；回调中的异常继续交给浏览器和公共测试工具报告。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      const wasHidden = element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress');
      return await finished === true && wasHidden && fetchCalls === 1 && xhrCalls === 0 && afterCalls === 1 &&
        beforeData.nodes[0] === text && afterData.nodes === beforeData.nodes && afterData.result === 0 &&
        afterData.from === 'chinese_simplified' && afterData.to === 'english' && translate.state === 0 &&
        element.firstChild === text && text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '启用 SSE 后收到 HTTP 200 普通空正文时失败收尾，不重复发起 XHR',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = true;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let fetchCalls = 0, xhrCalls = 0, beforeData, afterData, afterCalls = 0;
      // 空字符串也是完整普通响应，不能把它误作断流而重复请求或一直隐藏原文。
      window.fetch = function () {
        fetchCalls++;
        return Promise.resolve(new Response('', { status: 200, headers: { 'content-type': 'text/plain' } }));
      };
      window.XMLHttpRequest = class { open() {} setRequestHeader() {} send() { xhrCalls++; } };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { beforeData = data; });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; afterCalls++; });
      const finished = new Promise(resolve => {
        // 这里只限制用例等待，不改变运行库对网络请求的超时行为。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      const wasHidden = element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress');
      return await finished === true && wasHidden && fetchCalls === 1 && xhrCalls === 0 && afterCalls === 1 &&
        beforeData.nodes[0] === text && afterData.nodes === beforeData.nodes && afterData.result === 0 &&
        afterData.from === 'chinese_simplified' && afterData.to === 'english' && translate.state === 0 &&
        element.firstChild === text && text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: '不同源语种的原始错误正文逆序返回时分别结束各自请求并恢复全部原文',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'japanese';
      translate.request.sse.use = false;
      const chinese = document.createElement('span'), english = document.createElement('span');
      chinese.textContent = '你好'; english.textContent = 'Hello';
      chinese.style.cssText = english.style.cssText = 'display:inline-block;width:40px;height:20px';
      document.body.append(chinese, english);
      const chineseText = chinese.firstChild, englishText = english.firstChild;
      const pending = [], before = [], after = [];
      let renderFinishes = 0;
      // 两个语种由真实 execute 分别请求；传输层只保存 XHR，稍后按发送相反顺序交付原始正文。
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() { pending.push(this); }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { before.push(data); });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { after.push(data); });
      const finished = new Promise(resolve => {
        // 这是测试等待上限，不增加产品超时、重试或其他网络规则。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { renderFinishes++; clearTimeout(timer); resolve(true); });
      });
      translate.execute([chineseText, englishText]);
      const wasHidden = [chinese, english].every(element => element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress'));
      pending.slice().reverse().forEach(function (xhr, index) {
        // 放到异步任务中交付，不捕获回调异常；防止将语种闭包串线伪装成测试成功。
        setTimeout(function () {
          xhr.readyState = 4; xhr.status = 200;
          xhr.responseText = '<html>gateway error</html>'; xhr.response = xhr.responseText;
          xhr.onreadystatechange();
        }, index * 10);
      });
      return await finished === true && wasHidden && pending.length === 2 && before.length === 2 && after.length === 2 &&
        renderFinishes === 1 && translate.state === 0 && after.every(function (data, index) {
          const expectedText = data.from === 'chinese_simplified' ? chineseText : englishText;
          return data.from === pending[1 - index].data.from && ['chinese_simplified', 'english'].includes(data.from) &&
            data.to === 'japanese' && data.result === 0 && data.nodes.length === 1 && data.nodes[0] === expectedText &&
            before.some(item => item.nodes === data.nodes);
        }) && chineseText.nodeValue === '你好' && englishText.nodeValue === 'Hello' &&
        translate.node.get(chineseText).originalText === '你好' && translate.node.get(englishText).originalText === 'Hello' &&
        [chinese, english].every(element => !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress'));
    }
  },
  {
    remark: '请求期间改变目标语种后原始错误正文仍按请求开始时的目标语种收尾',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      const element = document.createElement('span');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      const text = document.createTextNode('你好');
      element.append(text); document.body.append(element);
      let sent = 0, requestData, beforeData, afterData, afterCalls = 0;
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++; requestData = this.data;
          setTimeout(() => {
            this.readyState = 4; this.status = 200;
            this.responseText = '<html>gateway error</html>'; this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { beforeData = data; });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; afterCalls++; });
      const finished = new Promise(resolve => {
        // 只防止本用例挂起；真实 post、send 和失败收尾仍按原实现执行。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      const wasHidden = element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress');
      // 请求已发出但响应尚未到达，此时全局目标变化不能改变旧请求的归属或请求数据。
      translate.to = 'korean';
      return await finished === true && wasHidden && sent === 1 && afterCalls === 1 &&
        requestData.from === 'chinese_simplified' && requestData.to === 'english' &&
        beforeData.to === 'english' && afterData.from === 'chinese_simplified' && afterData.to === 'english' &&
        afterData.result === 0 && afterData.nodes === beforeData.nodes && afterData.nodes[0] === text &&
        translate.to === 'korean' && translate.state === 0 && element.firstChild === text &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress');
    }
  },
  {
    remark: 'SSE done 事件返回 JSON null 时安全失败收尾，原始事件及响应拦截数据仍保留 null',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = true;
      const element = document.createElement('span'), text = document.createTextNode('你好');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      element.append(text); document.body.append(element);
      let fetchCalls = 0, xhrCalls = 0, beforeData, afterData, afterCalls = 0, renderFinishes = 0;
      let eventCalls = 0, eventName, eventData, responseCalls = 0, responseText;
      // 使用真实 SSE 解析和 execute 完成回调；JSON null 应按失败响应结束，不能遗留隐藏样式或重发 XHR。
      window.fetch = function () {
        fetchCalls++;
        return Promise.resolve(new Response('event: done\ndata: null\n\n', { headers: { 'content-type': 'text/event-stream' } }));
      };
      window.XMLHttpRequest = class { open() {} setRequestHeader() {} send() { xhrCalls++; } };
      // 只观察公开旁路和响应拦截，确保收尾处理没有把传输层的原始 null 改成其他值。
      translate.request.sse.onEvent = function (name, data) { eventCalls++; eventName = name; eventData = data; };
      translate.request.response = function (xhr) { responseCalls++; responseText = xhr.responseText; };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { beforeData = data; });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; afterCalls++; });
      const finished = new Promise(resolve => {
        // 等待上限只用于防止测试挂起，不规定产品超时，也不吞掉浏览器异步异常。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { renderFinishes++; clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      const wasHidden = element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress');
      return await finished === true && wasHidden && fetchCalls === 1 && xhrCalls === 0 && afterCalls === 1 && renderFinishes === 1 &&
        beforeData.lang === 'chinese_simplified' && beforeData.to === 'english' && beforeData.nodes[0] === text &&
        afterData.from === 'chinese_simplified' && afterData.to === 'english' && afterData.result === 0 &&
        afterData.nodes === beforeData.nodes && translate.state === 0 && element.firstChild === text && text.parentNode === element &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress') &&
        eventCalls === 1 && eventName === 'done' && eventData === null && responseCalls === 1 && responseText === 'null';
    }
  },
  {
    remark: 'SSE error 事件返回 JSON null 时安全失败收尾，原始事件及响应拦截数据仍保留 null',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = true;
      const element = document.createElement('span'), text = document.createTextNode('你好');
      element.style.cssText = 'display:inline-block;width:40px;height:20px';
      element.append(text); document.body.append(element);
      let fetchCalls = 0, xhrCalls = 0, beforeData, afterData, afterCalls = 0, renderFinishes = 0;
      let eventCalls = 0, eventName, eventData, responseCalls = 0, responseText;
      // error 事件也可能携带合法的 JSON null；保留真实请求链路，独立验证其失败收尾而非仅测试解析器。
      window.fetch = function () {
        fetchCalls++;
        return Promise.resolve(new Response('event: error\ndata: null\n\n', { headers: { 'content-type': 'text/event-stream' } }));
      };
      window.XMLHttpRequest = class { open() {} setRequestHeader() {} send() { xhrCalls++; } };
      // 对外事件与 response 的内容继续按原协议暴露 null，不能因 execute 内部防护而改变。
      translate.request.sse.onEvent = function (name, data) { eventCalls++; eventName = name; eventData = data; };
      translate.request.response = function (xhr) { responseCalls++; responseText = xhr.responseText; };
      translate.progress.api.startUITip();
      translate.lifecycle.execute.translateNetworkBefore.push(function (data) { beforeData = data; });
      translate.lifecycle.execute.translateNetworkAfter.push(function (data) { afterData = data; afterCalls++; });
      const finished = new Promise(resolve => {
        // 只限制本用例的等待；异常仍交给浏览器和公共测试工具报告，不在此转为成功。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { renderFinishes++; clearTimeout(timer); resolve(true); });
      });
      translate.execute([text]);
      const wasHidden = element.classList.contains('translatejs-text-element-hidden') && element.classList.contains('translate_api_in_progress');
      return await finished === true && wasHidden && fetchCalls === 1 && xhrCalls === 0 && afterCalls === 1 && renderFinishes === 1 &&
        beforeData.lang === 'chinese_simplified' && beforeData.to === 'english' && beforeData.nodes[0] === text &&
        afterData.from === 'chinese_simplified' && afterData.to === 'english' && afterData.result === 0 &&
        afterData.nodes === beforeData.nodes && translate.state === 0 && element.firstChild === text && text.parentNode === element &&
        text.nodeValue === '你好' && translate.node.get(text).originalText === '你好' &&
        !element.classList.contains('translatejs-text-element-hidden') && !element.classList.contains('translate_api_in_progress') &&
        eventCalls === 1 && eventName === 'error' && eventData === null && responseCalls === 1 && responseText === 'null';
    }
  },
  {
    remark: '忙碌时日志跳过数组首项 null，保留原参数并在出队后完成翻译',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      document.body.innerHTML = '<p id="selected">你好世界</p><aside>不翻译</aside>';
      const element = document.getElementById('selected'), text = element.firstChild;
      const docs = [null, element];
      const ticks = [], logs = [];
      // 只控制调度时钟和浏览器传输层，保留真实排队、出队、扫描、请求及渲染流程。
      window.setInterval = function (callback, delay) { ticks.push({ callback: callback, delay: delay }); return 811; };
      translate.log = function (message) { logs.push(message); };
      let sent = 0, afterCalls = 0, renderFinishes = 0;
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            const texts = JSON.parse(decodeURIComponent(this.data.text));
            this.readyState = 4; this.status = 200;
            this.responseText = JSON.stringify({ result: 1, from: this.data.from, to: this.data.to,
              text: texts.map(value => value === '你好世界' ? 'Hello world' : 'Unexpected') });
            this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.lifecycle.execute.translateNetworkAfter.push(function () { afterCalls++; });
      translate.state = 20;
      translate.execute(docs);
      // 日志只略过预览中的空项，不能删改原数组，也不能在忙碌时提前扫描或请求。
      const pending = translate.state === 20 && sent === 0 && translate.node.get(text) == null &&
        translate.waitingExecute.queue.length === 1 && translate.waitingExecute.queue[0] === docs &&
        docs.length === 2 && (0 in docs) && docs[0] === null && docs[1] === element && element.firstChild === text &&
        ticks.filter(item => item.delay === 500).length === 1 &&
        logs.some(message => typeof message === 'string' && message.endsWith(' (2)[P id=selected]'));
      const finished = new Promise(resolve => {
        // 只限制测试等待，异常仍由浏览器和公共测试工具报告，不规定产品请求超时。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { renderFinishes++; clearTimeout(timer); resolve(true); });
      });
      translate.state = 0;
      ticks.find(item => item.delay === 500).callback();
      return await finished === true && pending && sent === 1 && afterCalls === 1 && renderFinishes === 1 &&
        translate.state === 0 && translate.waitingExecute.queue.length === 0 &&
        docs.length === 2 && (0 in docs) && docs[0] === null && docs[1] === element &&
        element.firstChild === text && text.nodeValue === 'Hello world' &&
        translate.node.get(text).originalText === '你好世界' && document.querySelector('aside').textContent === '不翻译';
    }
  },
  {
    remark: '忙碌时日志跳过数组首项 undefined，保留原参数并在出队后完成翻译',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      document.body.innerHTML = '<p id="selected">你好世界</p><aside>不翻译</aside>';
      const element = document.getElementById('selected'), text = element.firstChild;
      const docs = [undefined, element];
      const ticks = [], logs = [];
      // 只控制调度时钟和浏览器传输层，保留真实排队、出队、扫描、请求及渲染流程。
      window.setInterval = function (callback, delay) { ticks.push({ callback: callback, delay: delay }); return 811; };
      translate.log = function (message) { logs.push(message); };
      let sent = 0, afterCalls = 0, renderFinishes = 0;
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            const texts = JSON.parse(decodeURIComponent(this.data.text));
            this.readyState = 4; this.status = 200;
            this.responseText = JSON.stringify({ result: 1, from: this.data.from, to: this.data.to,
              text: texts.map(value => value === '你好世界' ? 'Hello world' : 'Unexpected') });
            this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.lifecycle.execute.translateNetworkAfter.push(function () { afterCalls++; });
      translate.state = 20;
      translate.execute(docs);
      // 日志只略过预览中的空项，不能删改原数组，也不能在忙碌时提前扫描或请求。
      const pending = translate.state === 20 && sent === 0 && translate.node.get(text) == null &&
        translate.waitingExecute.queue.length === 1 && translate.waitingExecute.queue[0] === docs &&
        docs.length === 2 && (0 in docs) && docs[0] === undefined && docs[1] === element && element.firstChild === text &&
        ticks.filter(item => item.delay === 500).length === 1 &&
        logs.some(message => typeof message === 'string' && message.endsWith(' (2)[P id=selected]'));
      const finished = new Promise(resolve => {
        // 只限制测试等待，异常仍由浏览器和公共测试工具报告，不规定产品请求超时。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { renderFinishes++; clearTimeout(timer); resolve(true); });
      });
      translate.state = 0;
      ticks.find(item => item.delay === 500).callback();
      return await finished === true && pending && sent === 1 && afterCalls === 1 && renderFinishes === 1 &&
        translate.state === 0 && translate.waitingExecute.queue.length === 0 &&
        docs.length === 2 && (0 in docs) && docs[0] === undefined && docs[1] === element &&
        element.firstChild === text && text.nodeValue === 'Hello world' &&
        translate.node.get(text).originalText === '你好世界' && document.querySelector('aside').textContent === '不翻译';
    }
  },
  {
    remark: '忙碌时日志跳过数组首项空位，保留原参数并在出队后完成翻译',
    test: async function () {
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.request.sse.use = false;
      document.body.innerHTML = '<p id="selected">你好世界</p><aside>不翻译</aside>';
      const element = document.getElementById('selected'), text = element.firstChild;
      const docs = [, element];
      const ticks = [], logs = [];
      // 只控制调度时钟和浏览器传输层，保留真实排队、出队、扫描、请求及渲染流程。
      window.setInterval = function (callback, delay) { ticks.push({ callback: callback, delay: delay }); return 811; };
      translate.log = function (message) { logs.push(message); };
      let sent = 0, afterCalls = 0, renderFinishes = 0;
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() {
          sent++;
          setTimeout(() => {
            const texts = JSON.parse(decodeURIComponent(this.data.text));
            this.readyState = 4; this.status = 200;
            this.responseText = JSON.stringify({ result: 1, from: this.data.from, to: this.data.to,
              text: texts.map(value => value === '你好世界' ? 'Hello world' : 'Unexpected') });
            this.response = this.responseText;
            this.onreadystatechange();
          }, 0);
        }
      };
      translate.lifecycle.execute.translateNetworkAfter.push(function () { afterCalls++; });
      translate.state = 20;
      translate.execute(docs);
      // 日志只略过预览中的空项，不能删改原数组，也不能在忙碌时提前扫描或请求。
      const pending = translate.state === 20 && sent === 0 && translate.node.get(text) == null &&
        translate.waitingExecute.queue.length === 1 && translate.waitingExecute.queue[0] === docs &&
        docs.length === 2 && !(0 in docs) && docs[0] === undefined && docs[1] === element && element.firstChild === text &&
        ticks.filter(item => item.delay === 500).length === 1 &&
        logs.some(message => typeof message === 'string' && message.endsWith(' (2)[P id=selected]'));
      const finished = new Promise(resolve => {
        // 只限制测试等待，异常仍由浏览器和公共测试工具报告，不规定产品请求超时。
        const timer = setTimeout(() => resolve(false), 1000);
        translate.lifecycle.execute.renderFinish.push(function () { renderFinishes++; clearTimeout(timer); resolve(true); });
      });
      translate.state = 0;
      ticks.find(item => item.delay === 500).callback();
      return await finished === true && pending && sent === 1 && afterCalls === 1 && renderFinishes === 1 &&
        translate.state === 0 && translate.waitingExecute.queue.length === 0 &&
        docs.length === 2 && !(0 in docs) && docs[0] === undefined && docs[1] === element &&
        element.firstChild === text && text.nodeValue === 'Hello world' &&
        translate.node.get(text).originalText === '你好世界' && document.querySelector('aside').textContent === '不翻译';
    }
  },
  {
    remark: '关闭翻译接口时，登记分组的元素仍可从普通缓存渲染，扫描保留各节点的首遇原文',
    test: function () {
      translate.selectLanguageTag.show = false;
      translate.request.api.translate = '';
      translate.language.setLocal('chinese_simplified');
      translate.to = 'english';
      translate.whole.enableAll();
      translate.storage.set('hash_english_' + translate.util.hash('你好世界'), 'Hello world');
      translate.storage.set('hash_english_' + translate.util.hash('标题'), 'Title');
      const root = document.createElement('p');
      root.innerHTML = '你好世界<b>标题</b>';
      document.body.append(root);
      translate.group.addElements(root);
      const first = root.firstChild, second = root.lastChild.firstChild;
      let requests = 0;
      const logs = [];
      translate.log = message => logs.push(message);
      translate.lifecycle.execute.translateNetworkBefore.push(() => { requests++; });
      translate.execute(root);
      const batch = Object.values(translate.nodeQueue).find(item => item.scan?.snapshots.has(first));
      const warned = logs.some(message => typeof message === 'string' && message.includes('离线词典未命中'));
      return requests === 0 && !warned && translate.state === 0 && first.nodeValue === 'Hello world\u00a0' && second.nodeValue === 'Title' &&
        batch.scan.snapshots.get(first).text === '你好世界' && batch.scan.snapshots.get(second).text === '标题' &&
        batch.scan.scopes.some(scope => scope.root === root && scope.complete === true);
    }
  },
  ...[
    ['old-first', '切换语言后旧响应先到，新请求保持进行中直到其自身渲染'],
    ['new-first', '新语言已渲染后旧响应才到，页面和目标语种缓存仍属于新请求'],
    ['reset', '公开 reset 后旧的成功响应到达，页面保持源文且可以继续翻译']
  ].map(([input, remark]) => ({
    remark, input,
    test: async function (order) {
      const source = '你好世界', translated = { english: 'Hello world', spanish: 'Hola mundo' };
      const root = document.createElement('p');
      root.textContent = source; document.body.append(root);
      const node = root.firstChild;
      translate.setDocuments([root]);
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified');
      translate.request.sse.use = false;
      const requests = new Map(), finished = [], errors = [];
      translate.lifecycle.execute.renderFinish.push((uuid, language) => finished.push({ uuid, language }));
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        abort() { this.aborted = true; }
        send() { requests.set(this.data.to, this); }
      };
      async function deliver(language) {
        const xhr = requests.get(language);
        if (!xhr) throw new Error('未发起预期请求 ' + language);
        if (xhr.aborted) return;
        xhr.status = 200; xhr.readyState = 4;
        xhr.response = xhr.responseText = JSON.stringify({ result: 1, from: xhr.data.from, to: language, text: [translated[language]] });
        // HTTP 成功回调还会安排延迟的渲染收尾。用浏览器自己的计时器执行，并等待这次响应安排的回调。
        const originalTimer = window.setTimeout, followups = [];
        window.setTimeout = function (callback, delay, ...args) {
          let timer;
          followups.push(new Promise((resolve, reject) => {
            timer = originalTimer(() => {
              try { callback(...args); resolve(); } catch (error) { reject(error); }
            }, delay);
          }));
          return timer;
        };
        try { xhr.onreadystatechange(); }
        catch (e) { errors.push(language + ' 响应抛出 ' + e); }
        finally { window.setTimeout = originalTimer; }
        await Promise.all(followups);
      }
      function expectState(condition, message) { if (!condition) errors.push(message); }
      translate.changeLanguage('english');
      if (!requests.has('english') || node.nodeValue !== source) throw new Error('旧请求未进入等待状态');
      if (order === 'reset') {
        translate.reset({ selectLanguageRefreshRender: false });
        await deliver('english');
        expectState(translate.state === 0 && translate.to == null && node.nodeValue === source &&
          translate.node.get(node) == null, 'reset 后被旧响应重新激活');
      }
      translate.changeLanguage('spanish');
      if (!requests.has('spanish')) throw new Error('新语种未发起请求');
      if (order === 'old-first') {
        const pendingState = translate.state;
        await deliver('english');
        expectState(translate.state === pendingState && pendingState !== 0 && node.nodeValue === source &&
          finished.every(event => event.language !== 'spanish'), '旧响应提前结束或渲染当前任务');
      }
      await deliver('spanish');
      if (order === 'new-first') await deliver('english');
      const cacheKey = 'hash_spanish_' + translate.util.hash(source);
      expectState(root.firstChild === node && node.nodeValue === translated.spanish && translate.to === 'spanish' &&
        translate.language.getCurrent() === 'spanish' && translate.state === 0, '页面或任务状态未停留在新语种');
      expectState(translate.storage.get(cacheKey) === translated.spanish, '新语种缓存缺失或被其他语种覆盖');
      expectState(finished.filter(event => event.language === 'spanish').length === 1, '新语种应只完成一次渲染');
      if (errors.length) throw new Error(errors.join('；'));
      return true;
    }
  })),
  ...[
    ['mixed', '启用分组时登记区域交给处理器，其他节点分别命中缓存和普通请求'],
    ['missing', '未安装分组处理器时登记区与区域外正文均走普通翻译'],
    ['disabled', '禁用翻译接口时登记区域沿用普通缓存且不派发分组'],
    ['throw', '分组准备期间的用户条件抛错后普通缓存与请求仍可完成']
  ].map(([input, remark]) => ({
    remark, input,
    test: function (mode) {
      const root = document.createElement('div');
      root.innerHTML = '<p>分组<b>强调</b></p><aside>缓存</aside><section>请求</section>';
      document.body.append(root);
      const [region, cached, requested] = root.children, first = region.firstChild, second = region.lastChild.firstChild;
      translate.selectLanguageTag.show = false;
      translate.language.setLocal('chinese_simplified'); translate.to = 'english';
      translate.request.sse.use = false;
      translate.whole.enableAll();
      if (mode === 'throw') translate.group.addElements(region, () => { throw new Error('用户区域筛选出错'); });
      else translate.group.addElements(region);
      const groups = [], requests = [];
      if (mode === 'missing') translate.group._executeGroups = undefined;
      else translate.group._executeGroups = (uuid, batch) => groups.push(...batch);
      const words = { '分组': 'Group', '强调': 'Bold', '缓存': 'Cache', '请求': 'Request' };
      const cache = original => translate.storage.set('hash_english_' + translate.util.hash(original), words[original]);
      cache('缓存');
      if (mode !== 'mixed') { cache('分组'); cache('强调'); }
      if (mode === 'disabled') translate.request.api.translate = '';
      window.XMLHttpRequest = class {
        open() {}
        setRequestHeader() {}
        send() { requests.push(this); }
      };
      translate.execute(root);
      if (cached.textContent !== 'Cache') throw new Error('普通内容未命中缓存');
      if (mode === 'disabled') return !groups.length && !requests.length && requested.textContent === '请求' &&
        first.nodeValue.trim() === 'Group' && second.nodeValue === 'Bold' && translate.state === 0;
      if (requests.length !== 1) throw new Error('普通请求数量 ' + requests.length);
      const xhr = requests[0], sent = JSON.parse(decodeURIComponent(xhr.data.text));
      if (JSON.stringify(sent) !== JSON.stringify(['请求'])) throw new Error('普通请求收到 ' + JSON.stringify(sent));
      xhr.readyState = 4; xhr.status = 200;
      xhr.response = xhr.responseText = JSON.stringify({ result: 1, from: xhr.data.from, to: 'english', text: ['Request'] });
      xhr.onreadystatechange();
      if (requested.textContent !== 'Request') return false;
      if (mode !== 'mixed') return !groups.length && first.nodeValue.trim() === 'Group' && second.nodeValue === 'Bold';
      return groups.length === 1 && groups[0].to === 'english' && groups[0].nodes[0] === first &&
        groups[0].nodes[1] === second && JSON.stringify(groups[0].words) ===
        JSON.stringify([{ text: '分组', weight: 0 }, { text: '强调', weight: 1 }]);
    }
  }))
]);
