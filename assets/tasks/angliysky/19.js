(() => {
const source='https://doc.fipi.ru/ege/demoversii-specifikacii-kodifikatory/2027/aya_11_2027.zip';
const active=[
['Present Simple','V1; he/she/it → V-s','Факт или привычка','usually, every day','She walks to school.'],
['Present Continuous','am/is/are + V-ing','Процесс сейчас или временная ситуация','now, at the moment','She is walking home now.'],
['Present Perfect','have/has + V3','Опыт или результат к настоящему моменту','so far, yet, ever','She has finished the book.'],
['Present Perfect Continuous','have/has been + V-ing','Процесс длился до настоящего, важна длительность или виден его след','since Monday, for two hours','She has been reading for two hours.'],
['Past Simple','V2','Событие или привычка в законченном прошлом','yesterday, last year, ago','She wrote a letter yesterday.'],
['Past Continuous','was/were + V-ing','Процесс или фон в момент в прошлом','while, at eight yesterday','She was writing when I called.'],
['Past Perfect','had + V3','Результат уже был к другому моменту в прошлом','by then, by the time','She had left by the time I arrived.'],
['Past Perfect Continuous','had been + V-ing','Длительный процесс до момента в прошлом','for an hour before …','She had been waiting for an hour when I arrived.'],
['Future Simple','will + V1','Прогноз, обещание, решение в момент речи','probably, I think, tomorrow','I will call you tomorrow.'],
['Future Continuous','will be + V-ing','Процесс в определённый момент в будущем','this time tomorrow','I will be travelling this time tomorrow.'],
['Future Perfect','will have + V3','Результат будет достигнут к сроку','by Friday, by the time','I will have finished by Friday.'],
['Future Perfect Continuous','will have been + V-ing','Длительность к будущей точке','for ten years by …','By June, she will have been teaching for ten years.']];
const passive=[
['Present Simple','am/is/are + V3','Lunch is served at noon.'],['Past Simple','was/were + V3','The bridge was built in 1890.'],['Future Simple','will be + V3','The bridge will be opened tomorrow.'],['Present Continuous','am/is/are being + V3','The bridge is being repaired now.'],['Past Continuous','was/were being + V3','The bridge was being repaired when I arrived.'],['Present Perfect','have/has been + V3','The bridge has already been repaired.'],['Past Perfect','had been + V3','The bridge had been repaired before winter began.'],['Future Perfect','will have been + V3','The bridge will have been repaired by Friday.'],['После модального','can/must/should + be + V3','The bridge must be repaired.']];
const other=[
['Числительное','«Который по счёту?»','one → first; two → second; three → third; five → fifth; eight → eighth; nine → ninth; twelve → twelfth; twenty → twentieth'],
['Существительное','Количество и согласование','book → books; city → cities; child → children; person → people; tooth → teeth; mouse → mice; sheep → sheep'],
['Местоимение','Кого? Чей? Сам? Есть ли дальше существительное?','he → him / his / himself; she → her / hers / herself; they → them / their / theirs / themselves'],
['Степень сравнения','than — сравнение; of all — выделение из группы','small → smaller → smallest; useful → more useful → most useful; good → better → best; bad → worse → worst'],
['Неличная форма','Время уже выражено другим глаголом','enjoy + V-ing; decide + to V1; после can — V1; the book written in 1890 — V3 в определении']];
function table(c,heads,rows){return `<div role="region" aria-label="${c}" tabindex="0" style="overflow:auto"><table style="width:100%;min-width:${heads.length === 5 ? 620 : 440}px;border-collapse:collapse"><caption>${c}</caption><thead><tr>${heads.map(x=>`<th scope="col" style="padding:.35em;text-align:left">${x}</th>`).join('')}</tr></thead><tbody>${rows.map(([x,...r])=>`<tr><th scope="row" style="padding:.35em;text-align:left;border-top:1px solid var(--line)">${x}</th>${r.map(y=>`<td style="padding:.35em;border-top:1px solid var(--line)">${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
const tables=[table('12 форм Active',['Форма','Как строится','Когда нужна','Подсказки','Пример'],active),table('Passive: be в нужной форме + V3',['Форма','Как строится','Пример'],passive),table('Формы без выбора времени',['Что дано','Куда смотреть','Примеры'],other)];
const examples=[
['Кто выполняет действие?','The city ___ around the 8th century BC. (FOUND)','was founded','Город основали, он не выполняет действие. Дата — законченное прошлое, город один. FOUND здесь «основывать». В бланке WASFOUNDED.'],
['Есть ли уже сказуемое?','___ in southern Greece, the city was a trade centre. (SITUATE)','situated','Сказуемое was уже стоит после the city. До запятой нужно описание «расположенный», без was. В отдельном предложении It ___ on the Volga (LOCATE) нужно is located.'],
['Результат или длительность до настоящего?','Since 1896 archaeologists ___ there. (WORK)','have worked / have been working','Ключ ФИПИ принимает обе формы именно здесь. С результатом к настоящему, например Millions of tourists ___ Yaroslavl so far (VISIT), обычный ответ have visited.'],
['После enjoy','Tourists enjoy ___ at the ruins. (LOOK)','looking','После enjoy глагол принимает -ing. В другом тексте enjoy ___ along the embankment (WALK) ключ принимает walking и walks: прогулки можно выразить и существительным.'],
['Законченное прошлое: событие или фон?','The Corinthian Order quickly ___ a distinctive feature. (BECOME)','became','Это событие в историческом рассказе: V2, became. В тексте про свитеры для WEAR ключ принимает wore и were wearing: там допустимы описания привычки и процесса.'],
['Порядок и число','the ___ naval battle (ONE); especially for ___, who don’t like … (CHILD)','first; children','Сражение первое по счёту, артикль уже есть. Child даёт неправильное множественное children.'],
['Местоимения и сравнение (авторский пример)','I gave ___ the key (SHE). This route is ___ than the old one (GOOD).','her; better','Кому дали? Her. Than связывает две сравниваемые вещи, поэтому better, не best.']
];
const p=(text,answer,hint,explanation)=>({text,answer,hint,explanation,accepted:[answer,answer.replaceAll(' ','')]});
const practices=[
p('The school museum opened in 2010. It ___ by a history teacher that year. (CREATE)','was created','Музей сам создавал или его создали?','Past Simple Passive: was + created.'),
p('The ___ map on display was hers. (ONE)','first','Которая по счёту?','One → first. The уже написано.'),
p('Last spring we ___ a rare map to the collection. (ADD)','added','Last spring — законченный период.','Действие выполнили we, значит Active: added.'),
p('Several ___ from a local school came to see it. (CHILD)','children','После several нужно множественное.','Child → children, не childs.'),
p('So far, 500 people ___ our online exhibition, and the number is still rising. (VISIT)','have visited','Важно количество к настоящему.','Present Perfect: have + visited.'),
p('The history club decided ___ more photos for the website. (TAKE)','to take','Время выражает decided.','Decide + to + V1.'),
p('Behind our school is a garden. ___ in 2018, it soon became a meeting place. (DESIGN)','designed','Сказуемое became уже написано.','Оборот описывает сад. Нужна V3, без was.'),
p('When the bell rang yesterday, the volunteers ___ the fence. They were halfway through. (PAINT)','were painting','Звонок — точка, покраска — процесс.','Past Continuous: were + painting.'),
p('I gave ___ some water when they took a break. (THEY)','them','Дал кому?','Нужна объектная форма them.'),
p('One volunteer says the new fence looks ___ than the old one. (GOOD)','better','Than: сравни две вещи.','Good → better.'),
p('By the time we arrived, the benches ___, so the paint was dry. (PAINT)','had been painted','Скамейки покрасили до нашего прихода.','Результат к моменту в прошлом, действие над скамейками: had been painted.'),
p('Next Monday, the tools must ___ before we use them again. (CLEAN)','be cleaned','Must уже есть. Кто получает действие?','После must: be + V3 для Passive.')];
practices.forEach((q,i)=>{q.number=19+i%6;});
practices[0].group='Текст 1 · The school museum';
practices[6].group='Текст 2 · A community garden';
window.EAZY_CONTENT=window.EAZY_CONTENT||{};
window.EAZY_CONTENT[19]={
defaultView:'full',
derivationTitle:'Таблицы и раскрывающиеся разборы',
cheatTables:tables,
retryPractice:true,
intro:'ЕГЭ по английскому, № 19–24: как выбрать нужную форму, три таблицы и два тренировочных текста.',
theory:`Ниже — <a href="#derivation">раскрывающиеся разборы и таблицы</a>. Формат сверен с <a href="${source}">письменной демоверсией ФИПИ‑2027</a>, с. 13–14, ключи на с. 28. № 19–24 — грамматическая форма, № 25–29 — словообразование.<br><br>Начни не с выбора времени, а с роли пропуска. The ___ day (ONE) → first. The bridge ___ in 1890 (BUILD) → was built: мост построили, поэтому Passive, 1890 — прошлое, bridge — один.`,
steps:['Прочитай всё предложение и хотя бы одно соседнее.','Проверь часть речи и роль пропуска. Если это сказуемое: кто действует, когда и важнее процесс или результат?','Проверь согласование и написание. В бланк — без пробелов и знаков препинания: was built → WASBUILT.'],
formulas:[{title:'Active',text:'V1: write; V2: wrote; V3: written. Маркеры — подсказки, не готовое решение.'},{title:'Passive',text:'Форма be + V3. Being — процесс; been — после have/has/had.'},{title:'Не только глаголы',text:'ONE → first. CHILD → children. GOOD → better/best. SHE → her/hers/herself, в зависимости от роли.'}],
derivation:[{title:'Три таблицы',text:tables.map((t,i)=>`<details><summary>${['Active: 12 форм','Passive','Формы без выбора времени'][i]}</summary>${t}</details>`).join('')+'<p>For two years подходит и к I lived there for two years (период закончился), и к I have lived here for two years (всё ещё здесь). После did not — V1: did not go. Для состояний вроде know обычно не нужен Continuous.</p><p>Правила Passive дополнительно сверены с <a href="https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/passives">British Council</a>.</p>'},{title:'Разборы форм из демоверсии',text:examples.map(([a,b,c,d])=>`<details><summary>${a}</summary><p lang="en">${b}</p><p><strong>${c}</strong>. ${d}</p></details>`).join('')}],practices};
})();
