/** 起動時にコード欄へ表示する記述例 */
export const SAMPLE_SCREEN = `<screen version="1" name="ユーザー一覧" device="tablet">
    <row height="fill">
        <column width="180" padding="16" gap="8">
            <heading level="2">メニュー</heading>
            <link>ホーム</link>
            <link>ユーザー</link>
        </column>
        <divider />
        <column width="fill" padding="24" gap="16">
            <row justify="between" align="center">
                <heading>ユーザー一覧</heading>
                <link>追加</link>
            </row>
            <divider />
            <row gap="16">
                <box title="詳細" width="2fr" padding="16" gap="8">
                    <text>名前：山田</text>
                    <text>所属：開発部</text>
                </box>
                <box title="操作" width="1fr" padding="16">
                    <link>編集</link>
                </box>
            </row>
        </column>
    </row>
</screen>
`;
