document.addEventListener('DOMContentLoaded', function() {
  const toggleButton = document.getElementById('toggleExtension');
  const clearButton = document.getElementById('clearCanvas');
  const status = document.getElementById('status');

  // 現在の状態を取得して表示を更新
  chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
    chrome.tabs.sendMessage(tabs[0].id, {action: 'getExtensionState'}, function(response) {
      if (response && response.isExtensionActive) {
        updateUI(true);
      } else {
        updateUI(false);
      }
    });
  });

  toggleButton.addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {action: 'toggleExtension'}, function(response) {
        if (response) {
          updateUI(response.isExtensionActive);
        }
      });
    });
  });

  clearButton.addEventListener('click', function() {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      chrome.tabs.sendMessage(tabs[0].id, {action: 'clearCanvas'});
    });
  });

  function updateUI(isExtensionActive) {
    if (isExtensionActive) {
      toggleButton.textContent = '機能を停止';
      toggleButton.classList.add('active');
      status.textContent = '機能: ON';
      clearButton.style.display = 'block';
    } else {
      toggleButton.textContent = '機能を開始';
      toggleButton.classList.remove('active');
      status.textContent = '機能: OFF';
      clearButton.style.display = 'none';
    }
  }
});