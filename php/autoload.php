<?php
/**
 * 載入全部類別。用法：require __DIR__ . '/php/autoload.php';
 * 色票與動畫類別先載入，ui-cards、ui-post、ui-table 會用到它們。
 */
require_once __DIR__ . '/UiPalette.php';
require_once __DIR__ . '/UiElement.php';
require_once __DIR__ . '/UiMotion.php';
require_once __DIR__ . '/UiCards.php';
require_once __DIR__ . '/UiPost.php';
require_once __DIR__ . '/UiTable.php';
