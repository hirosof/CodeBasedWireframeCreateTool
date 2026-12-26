/** 「サンプルを開く」で選べる例。それぞれ、別の書き方を示す */
export interface Sample {
  title: string;
  description: string;
  code: string;
}

export const SAMPLES: readonly Sample[] = [
  {
    title: "一覧画面",
    description: "ヘッダー、メニュー、表のある基本の画面",
    code: `<screen version="1" name="ユーザー一覧" width="560" height="440">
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
`,
  },
  {
    title: "スマートフォンの画面",
    description: "縦に並べた、幅の狭い画面",
    code: `<screen version="1" name="ホーム" device="phone">
    <header padding="16" justify="between" align="center">
        <heading level="2">ホーム</heading>
        <link>設定</link>
    </header>
    <divider />
    <main padding="16" gap="16">
        <image width="fill" height="160">お知らせの画像</image>
        <heading level="2">最近の記録</heading>
        <box title="今日" padding="16" gap="8">
            <text>散歩　30分</text>
            <text>読書　1時間</text>
        </box>
        <box title="昨日" padding="16" gap="8">
            <text>買い物</text>
        </box>
        <button variant="primary" width="fill">記録を追加</button>
    </main>
    <divider />
    <footer padding="16" justify="between">
        <text>ホーム</text>
        <link>一覧</link>
        <link>グラフ</link>
        <link>その他</link>
    </footer>
</screen>
`,
  },
  {
    title: "ダイアログのある画面",
    description: "表示する状態を切り替える書き方",
    code: `<screen version="1" name="ユーザーの詳細" width="560" height="440">
    <header padding="16" justify="between" align="center">
        <heading>ユーザーの詳細</heading>
        <row gap="8">
            <button>編集</button>
            <button>削除</button>
        </row>
    </header>
    <divider />
    <main padding="16" gap="8">
        <text>名前：山田</text>
        <text>所属：開発部</text>
    </main>

    <!-- どの dialog を表示するかは、プレビューの上の「ダイアログ」で選びます -->
    <dialog name="編集" title="ユーザーの編集" width="360" padding="16" gap="16">
        <input label="名前" value="山田" width="fill" />
        <select label="所属" width="fill">
            <item>開発部</item>
            <item>営業部</item>
        </select>
        <row justify="end" gap="8">
            <button>キャンセル</button>
            <button variant="primary">保存</button>
        </row>
        <!-- 中に書いた dialog は、外側の dialog に重なります -->
        <dialog name="破棄の確認" title="変更の破棄" width="280" padding="16" gap="16">
            <text>変更を破棄しますか？</text>
            <row justify="end" gap="8">
                <button>戻る</button>
                <button variant="primary">破棄する</button>
            </row>
        </dialog>
    </dialog>
    <dialog name="削除の確認" title="ユーザーの削除" width="320" padding="16" gap="16">
        <text>「山田」を削除しますか？</text>
        <row justify="end" gap="8">
            <button>キャンセル</button>
            <button variant="primary">削除する</button>
        </row>
    </dialog>
</screen>
`,
  },
  {
    title: "複数の画面と共通部品",
    description: "プロジェクトで、画面をまとめる書き方",
    code: `<project version="1" name="サンプルアプリ">
    <component name="ヘッダー">
        <header padding="12" justify="between" align="center">
            <heading level="2">サンプルアプリ</heading>
            <row gap="16">
                <link>ホーム</link>
                <link>ユーザー</link>
            </row>
        </header>
        <divider />
    </component>
    <component name="削除の確認">
        <dialog name="削除の確認" title="削除" width="320" padding="16" gap="16">
            <text>選んだ項目を削除しますか？</text>
            <row justify="end" gap="8">
                <button>キャンセル</button>
                <button variant="primary">削除する</button>
            </row>
        </dialog>
    </component>

    <screen name="ホーム" width="480" height="400">
        <use component="ヘッダー" />
        <main padding="16" gap="16">
            <heading>ホーム</heading>
            <text>登録しているユーザーは2人です。</text>
            <button variant="primary">ユーザーを見る</button>
        </main>
    </screen>
    <screen name="ユーザー一覧" width="480" height="400">
        <use component="ヘッダー" />
        <main padding="16" gap="16">
            <row justify="between" align="center">
                <heading>ユーザー一覧</heading>
                <button>削除</button>
            </row>
            <table>
                <tr><th>名前</th><th>所属</th></tr>
                <tr><td>山田</td><td>開発部</td></tr>
                <tr><td>佐藤</td><td>営業部</td></tr>
            </table>
        </main>
        <use component="削除の確認" />
    </screen>
</project>
`,
  },
];
