
import { AppState, UIComponent } from '../types';

export const generateAppHtml = (state: AppState): string => {
  const componentsHtml = state.components.map(comp => {
    let element = '';
    const classes = comp.tailwindClasses;
    
    switch (comp.type) {
      case 'button':
        element = `<button class="${classes}" onclick="handleAction('${comp.id}', '${comp.actionType}', '${comp.actionValue}')">${comp.label || 'Button'}</button>`;
        break;
      case 'text':
        element = `<div class="${classes}">${comp.content || ''}</div>`;
        break;
      case 'input':
        element = `<input type="text" placeholder="${comp.placeholder || ''}" class="${classes}" />`;
        break;
      case 'graphic':
        element = `<img src="${comp.src || ''}" class="${classes}" alt="Graphic" />`;
        break;
      case 'card':
        element = `<div class="shadow-lg bg-white p-4 ${classes}">${comp.content || ''}</div>`;
        break;
      case 'container':
        element = `<div class="border p-4 ${classes}">${comp.content || ''}</div>`;
        break;
    }
    return `<div class="m-2 inline-block">${element}</div>`;
  }).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${state.title}</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>
        body { font-family: system-ui, -apple-system, sans-serif; }
    </style>
</head>
<body class="${state.theme === 'dark' ? 'bg-slate-900 text-white' : 'bg-gray-50 text-slate-900'} min-h-screen p-8">
    <div id="app-root" class="max-w-4xl mx-auto">
        <header class="mb-8 border-b pb-4 flex justify-between items-center">
            <h1 class="text-3xl font-bold">${state.title}</h1>
            <div id="counter-display" class="bg-blue-500 text-white px-4 py-1 rounded-full font-bold">Counter: 0</div>
        </header>
        <main class="flex flex-wrap items-start">
            ${componentsHtml}
        </main>
    </div>

    <script>
        let counter = 0;
        function handleAction(id, type, value) {
            if (type === 'alert') alert(value || 'Action triggered!');
            if (type === 'log') console.log('App Log:', value);
            if (type === 'counter') {
                counter++;
                document.getElementById('counter-display').innerText = 'Counter: ' + counter;
            }
        }
    </script>
</body>
</html>`;
};

export const downloadFile = (filename: string, content: string) => {
  const element = document.createElement('a');
  const file = new Blob([content], {type: 'text/html'});
  element.href = URL.createObjectURL(file);
  element.download = filename;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
};
