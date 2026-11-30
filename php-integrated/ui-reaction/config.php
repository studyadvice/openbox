<?php
/**
 * ui-reaction 設定：reaction.php、install.php、test/records.php 共用。
 * 這個檔案只放設定值，不做任何事。部署前請改成自己的資料庫帳號密碼。
 */
return [
    /* 資料庫連線（MariaDB 10.0 以上） */
    'db_host'    => 'localhost',
    'db_port'    => 3306,
    'db_name'    => 'your_database',
    'db_user'    => 'your_user',
    'db_pass'    => 'your_password',

    /* 資料表前綴：實際的資料表名稱是「前綴 + reactions」，例如 sa_reactions。
       只能用小寫英文、數字與底線，最長 20 個字。 */
    'prefix'     => 'sa_',

    /* 允許送出反應的網域。空陣列表示只接受和 reaction.php 同一個網域的網頁。
       例如 ['https://www.example.com', 'https://lesson.example.com'] */
    'allowed_origins' => [],

    /* 防灌票：同一個訪客在 window 秒內最多送出幾筆；同一個 IP 的上限較寬，因為教室常共用 IP */
    'rate_window'      => 60,
    'rate_per_visitor' => 30,
    'rate_per_ip'      => 600,
];
