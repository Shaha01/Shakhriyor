# Стили портфолио

Каждый стиль — отдельная страница `styles/<id>/index.html` со своими `style.css` и `main.js`.
Два исключения: основной стиль «Студия» открывается с главной (`index.html` в корне, код в `styles/studio/`), «Гонки» — это `racing.html` в корне.
Список стилей, их названия, цвета и флаг `ready` лежат в `assets/js/styles.js`.
Картинки для меню: `media/styles/<id>-s.webp` (480×300) и `<id>-l.webp` (1600×1000).

Чтобы стиль появился в меню открытым, поставь ему `ready: true` в `styles.js`.

## Каркас страницы

```html
<!doctype html>
<html lang="ru" data-style="<id>">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <script src="../../assets/js/styles.js"></script>
  <title>Abrorov Shahriyor</title>
  <link rel="canonical" href="https://shaha01.github.io/Shakhriyor/">
  <link rel="stylesheet" href="../../assets/css/switch.css">
  <link rel="stylesheet" href="style.css">
</head>
<body data-title="meta.title">
  <!-- разметка стиля: #projects, #app, #about, #contact, футер с авторством,
       кнопка меню стилей: <button data-style-open>…</button> -->
  <script src="../../assets/js/config.js"></script>
  <script src="../../assets/js/i18n.js"></script>
  <script src="../../assets/js/github.js"></script>
  <script src="../../assets/js/sound.js"></script>
  <script src="../../assets/js/kit.js"></script>
  <script src="../../assets/js/switch.js"></script>
  <script src="main.js"></script>
</body>
</html>
```

`main.js` стиля строит разметку из `KIT.projects()`, добавляет свои тексты через `KIT.addStrings({ ru: {}, en: {}, uz: {} })`
и в конце вызывает `KIT.start()`. Подсказки по атрибутам (`data-i18n`, `data-lang`, `data-link`, `data-cv` …) в начале `assets/js/kit.js`.

Звуки стиля: `KIT.sfx.register("имя", fn)` с примитивами `KIT.sfx.lib.tone/noise`, фон — `KIT.sfx.ambient((ctx, out) => …)`.
Звук включается только после первого клика, выключатель общий для всех стилей.

Переход между стилями: страница открывается закрытой цветом стиля и раскрывается кругом (`switch.css`).
Страница с `data-no-hint` на `<html>` не показывает подсказку про другие стили (так сделана «Студия»).
Стиль со своим вступлением ставит `data-own-arrival` на `<html>` и читает `STYLES.arrival()`.

Обязательно в каждом стиле: проекты, Kanatabi, обо мне, контакты и форма, футер с авторством,
RU/EN/UZ, телефон, `prefers-reduced-motion`.
