/** 「サンプルを開く」で開く画面 */
export const SAMPLE_SCREEN = `<screen version="1" name="ユーザー一覧" width="560" height="440">
    <header padding="12" justify="between" align="center">
        <heading>ユーザー一覧</heading>
        <button variant="primary">追加</button>
    </header>
    <divider />
    <row height="fill">
        <column width="140" padding="12">
            <menu selected="ユーザー">
                <item>ホーム</item>
                <item>ユーザー</item>
                <item>設定</item>
            </menu>
        </column>
        <divider />
        <main padding="16" gap="16">
            <input label="検索" placeholder="名前で検索" width="fill" />
            <table>
                <tr><th>名前</th><th>所属</th></tr>
                <tr><td>山田</td><td>開発部</td></tr>
                <tr><td>佐藤</td><td>営業部</td></tr>
            </table>
        </main>
    </row>
</screen>
`;
