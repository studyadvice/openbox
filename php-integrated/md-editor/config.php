<?php
/**
 * md-editor 留言設定：receive.php、install.php、test/records.php 共用。
 * 這個檔案只放設定值，不做任何事。部署前請改成自己的資料庫帳號密碼。
 */
return [
    /* 資料庫連線（MariaDB 10.0 以上） */
    'db_host'    => 'localhost',
    'db_port'    => 3306,
    'db_name'    => 'your_database',
    'db_user'    => 'your_user',
    'db_pass'    => 'your_password',

    /* 資料表前綴：實際的資料表名稱是「前綴 + md_messages」，例如 sa_md_messages。
       只能用小寫英文、數字與底線，最長 20 個字。 */
    'prefix'     => 'sa_',

    /* 允許送出留言的網域。空陣列表示只接受和 receive.php 同一個網域的網頁。 */
    'allowed_origins' => [],

    /* 留言字數 */
    'min_chars'  => 2,
    'max_chars'  => 20000,

    /* 防灌票：同一個訪客兩篇之間至少隔幾秒、一小時最多幾篇；同一個 IP 一小時最多幾篇（教室常共用 IP，所以放寬） */
    'gap_seconds'          => 10,
    'per_visitor_per_hour' => 30,
    'per_ip_per_hour'      => 600,
];
