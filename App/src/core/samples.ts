import type { Screen } from "./model";
import { createProjectParser, splitProject } from "./project";

/** 「サンプルを開く」で選べる例。それぞれ、別の書き方を示す */
export interface Sample {
  title: string;
  description: string;
  /** 選ぶ画面で見るだけでは、分からないこと */
  note?: string;
  code: string;
}

export const isProjectSample = ({ code }: Sample) => code.startsWith("<project");

/** サンプルの画面を、書いた順に返す */
export function sampleScreens({ code }: Sample): Screen[] {
  const split = splitProject(code);
  const entries = "errors" in split ? [{ id: 0, kind: "screen" as const, code }] : split.project.entries;
  const views = createProjectParser()(entries);
  return entries.flatMap(({ id, kind }) => (kind === "screen" && views.get(id)?.screen) || []);
}

export const SAMPLES: readonly Sample[] = [
  {
    title: "一覧画面",
    description: "ヘッダー、サイドバー、表のある基本の画面",
    code: `<screen version="1" name="ユーザー一覧" width="560" height="440">
    <header padding="12" justify="between" align="center">
        <heading>ユーザー一覧</heading>
        <button variant="primary">追加</button>
    </header>
    <divider />
    <row height="fill">
        <sidebar width="140" padding="12">
            <menu selected="ユーザー">
                <item>ホーム</item>
                <item>ユーザー</item>
                <item>設定</item>
            </menu>
        </sidebar>
        <divider />
        <main padding="16" gap="16">
            <input label="検索" placeholder="名前で検索" width="fill" />
            <table>
                <tr><th>名前</th><th>所属</th><th>状態</th></tr>
                <tr><td>山田</td><td>開発部</td><td><badge variant="primary">有効</badge></td></tr>
                <tr><td>佐藤</td><td>営業部</td><td><badge>招待中</badge></td></tr>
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
            <button>履歴</button>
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
    <!-- position を書くと、画面の端に付きます -->
    <dialog name="履歴" title="変更の履歴" position="right" width="240" padding="16" gap="16">
        <list>
            <item>所属を変更（4月1日）</item>
            <item>登録（3月15日）</item>
        </list>
        <spacer />
        <button>閉じる</button>
    </dialog>
</screen>
`,
  },
  {
    title: "設定画面",
    description: "ウィンドウの枠と、開閉するメニューや項目のある画面",
    code: `<screen version="1" name="設定" width="640" height="480" frame="window">
    <row height="fill">
        <sidebar width="180" padding="12">
            <!-- 項目の中に menu を書くと入れ子になり、open="false" で閉じた形になります -->
            <menu>
                <item>全般</item>
                <item>通知
                    <menu selected="音">
                        <item>音</item>
                        <item>メール</item>
                    </menu>
                </item>
                <item open="false">アカウント
                    <menu>
                        <item>プロフィール</item>
                        <item>パスワード</item>
                    </menu>
                </item>
            </menu>
        </sidebar>
        <divider />
        <main padding="16" gap="16">
            <heading level="2">音</heading>
            <switch checked="true">通知音を鳴らす</switch>
            <slider label="音量" value="70" />
            <box title="時間帯" open="true" padding="16" gap="16">
                <column gap="4">
                    <switch>夜間は鳴らさない</switch>
                    <text variant="note">次の時間は、通知音を止めます</text>
                </column>
                <row gap="16">
                    <input label="開始" value="22:00" width="fill" />
                    <input label="終了" value="7:00" width="fill" />
                </row>
            </box>
            <box title="詳細設定" open="false" padding="16">
                <checkbox>画面を開いている間も鳴らす</checkbox>
            </box>
        </main>
    </row>
</screen>
`,
  },
  {
    title: "予定表",
    description: "タブで切り替える、月のカレンダーと時間割",
    code: `<screen version="1" name="予定表" width="640" height="auto" padding="16" gap="16">
    <heading>予定表</heading>
    <tabs selected="月">
        <!-- プレビューのタブを押すと、中身が切り替わります -->
        <tabItem title="月">
            <calendar month="2027/4">
                <day date="1">
                    <event>入社式</event>
                </day>
                <day date="14">
                    <event>定例会議</event>
                </day>
                <!-- to を書くと、その日まで続く予定になります -->
                <day date="20">
                    <event to="22" variant="primary">研修</event>
                </day>
            </calendar>
        </tabItem>
        <tabItem title="日">
            <timetable start="9:00" end="13:00">
                <lane title="会議室A">
                    <event start="9:30" end="10:30">定例会議</event>
                </lane>
                <lane title="会議室B">
                    <event start="11:00" end="12:00">面談</event>
                </lane>
            </timetable>
        </tabItem>
    </tabs>
</screen>
`,
  },
  {
    title: "中身が収まらない画面",
    description: "高さの決め方による、伸びるときの表示の違い",
    note: "ここでは、3つとも同じに見えます。開くと、破線の有無や色と、プレビューの右上に出るサイズの表示で、違いが分かります。",
    code: `<project version="1" name="中身が収まらない画面">
    <screen name="高さを決める" width="480" height="280">
        <!-- 一覧の3画面は、高さの決め方だけが違います -->
        <!-- 収まらないと、画面が下に伸びます -->
        <!-- 280の位置の破線は、本来の高さです -->
        <!-- なくすには、height を大きくするか、auto にします -->
        <use component="お知らせ" />
    </screen>
    <screen name="下限を決める" width="480" minHeight="280">
        <!-- 高さは中身に合い、少なくても280を確保します -->
        <!-- 伸びても、280の位置に破線は出ません -->
        <use component="お知らせ" />
    </screen>
    <screen name="上限を決める" width="480" maxHeight="280">
        <!-- 高さは中身に合い、280を超えると赤い破線が出ます -->
        <!-- 超えた分も切れずに、最後まで表示します -->
        <use component="お知らせ" />
    </screen>

    <component name="お知らせ">
        <header padding="16">
            <heading>お知らせ</heading>
        </header>
        <divider />
        <main padding="16" gap="16">
            <!-- 部品も下に伸び、続く部品はその分だけ下がります -->
            <!-- 箱の中の破線は、この box の height の位置です -->
            <box title="メンテナンス" height="100" padding="16" gap="8">
                <text>4月1日の午前2時から5時まで、サービスを停止します。</text>
                <text>停止中は、保存していない内容が失われることがあります。</text>
                <text>作業中の方は、早めに保存してください。</text>
            </box>
            <box title="新しい機能" padding="16">
                <text>一覧を名前で検索できるようになりました。</text>
            </box>
        </main>
    </component>
</project>
`,
  },
  {
    title: "複数の画面と共通部品",
    description: "外枠と全体の値を1か所で決め、画面をまとめる書き方",
    code: `<project version="1" name="会員サイト">
    <!-- どこでも同じ値は、ここで1回だけ決めます。使う所には %名前% と書きます -->
    <vars>
        <var name="アプリ名" value="サンプルアプリ" />
        <var name="サイト" value="https://example.com" />
    </vars>

    <component name="外枠" previewWidth="480">
        <header padding="12" justify="between" align="center">
            <heading level="2">%アプリ名%</heading>
            <menu direction="row">
                <item>ホーム</item>
                <item>ユーザー</item>
            </menu>
        </header>
        <divider />
        <main padding="16" gap="16">
            <!-- 呼び出す側の use の中に書いた部品が、ここに入ります -->
            <slot />
        </main>
    </component>
    <component name="削除の確認">
        <dialog name="削除の確認" title="削除" width="320" padding="16" gap="16">
            <text>このユーザーを削除しますか？</text>
            <row justify="end" gap="8">
                <button>キャンセル</button>
                <button variant="primary">削除する</button>
            </row>
        </dialog>
    </component>

    <screen name="ホーム" width="480" height="400" frame="browser" title="%アプリ名%" url="%サイト%/">
        <!-- selected は、外枠の中のメニューに届きます -->
        <use component="外枠" selected="ホーム">
            <heading>ホーム</heading>
            <text>登録しているユーザーは2人です。</text>
            <button variant="primary">ユーザーを見る</button>
        </use>
    </screen>
    <!-- folder が同じ画面は、一覧で1つのフォルダーに入ります -->
    <screen name="ユーザー一覧" folder="ユーザー" width="480" height="400" frame="browser" title="%アプリ名%" url="%サイト%/users">
        <use component="外枠" selected="ユーザー">
            <heading>ユーザー一覧</heading>
            <table>
                <tr><th>名前</th><th>所属</th></tr>
                <tr><td>山田</td><td>開発部</td></tr>
                <tr><td>佐藤</td><td>営業部</td></tr>
            </table>
        </use>
    </screen>
    <screen name="ユーザーの詳細" folder="ユーザー" width="480" height="400" frame="browser" title="%アプリ名%" url="%サイト%/users/1">
        <use component="外枠" selected="ユーザー">
            <row justify="between" align="center">
                <heading>山田</heading>
                <button>削除</button>
            </row>
            <text>所属：開発部</text>
        </use>
        <use component="削除の確認" />
    </screen>
</project>
`,
  },
  {
    title: "値を渡す共通部品とくり返し",
    description: "内容の違う同じ形を、1つの共通部品で描く書き方",
    code: `<project version="1" name="商品の管理">
    <component name="商品カード" previewWidth="200">
        <!-- param で宣言した名前を、{名前} と書いた所に入れます -->
        <param name="名前" default="商品名" />
        <param name="価格" default="1,000円" />
        <param name="状態" default="在庫あり" />
        <!-- 空の値は、属性を書かないのと同じになります -->
        <param name="強調" default="" description="状態を目立たせるなら primary" />
        <box padding="12" gap="8">
            <image height="80">{名前}の写真</image>
            <heading level="3">{名前}</heading>
            <row justify="between" align="center">
                <text>{価格}</text>
                <badge variant="{強調}">{状態}</badge>
            </row>
        </box>
    </component>
    <component name="確認">
        <!-- default のない値は、呼び出すときに必ず渡します -->
        <param name="操作" description="削除、公開など" />
        <param name="質問" />
        <dialog name="{操作}の確認" title="{操作}" width="320" padding="16" gap="16">
            <text>{質問}</text>
            <row justify="end" gap="8">
                <button>キャンセル</button>
                <button variant="primary">{操作}する</button>
            </row>
        </dialog>
    </component>

    <screen name="おすすめ" width="640" height="280">
        <main padding="16" gap="16">
            <heading>おすすめ</heading>
            <!-- 内容が違うときは、set でそれぞれの値を渡します -->
            <row gap="16">
                <use component="商品カード" width="fill">
                    <set name="名前" value="コーヒー豆" />
                    <set name="価格" value="1,200円" />
                </use>
                <use component="商品カード" width="fill">
                    <set name="名前" value="マグカップ" />
                    <set name="価格" value="1,800円" />
                    <set name="状態" value="新着" />
                    <set name="強調" value="primary" />
                </use>
                <use component="商品カード" width="fill">
                    <set name="名前" value="ドリッパー" />
                    <set name="価格" value="2,400円" />
                    <set name="状態" value="入荷待ち" />
                </use>
            </row>
        </main>
    </screen>
    <screen name="商品一覧" width="640" height="480">
        <main padding="16" gap="16">
            <row gap="8" align="center">
                <heading width="fill">商品一覧</heading>
                <button>削除</button>
                <button variant="primary">公開</button>
            </row>
            <!-- 同じ形を並べるだけなら、for でくり返します。{n} は通し番号です -->
            <!-- grid の中に置くと、3列で折り返します -->
            <grid columns="3" gap="16">
                <for count="5" counter="n">
                    <use component="商品カード">
                        <set name="名前" value="商品{n}" />
                    </use>
                </for>
            </grid>
        </main>
        <!-- 同じ dialog を、文言を変えて使い回します -->
        <use component="確認">
            <set name="操作" value="削除" />
            <set name="質問" value="選んだ商品を削除しますか？" />
        </use>
        <use component="確認">
            <set name="操作" value="公開" />
            <set name="質問" value="選んだ商品を公開しますか？" />
        </use>
    </screen>
</project>
`,
  },
  {
    title: "年間カレンダー",
    description: "短いコードで、同じ形を12か月分並べる書き方",
    code: `<project version="1" name="年間カレンダー">
    <vars>
        <!-- ここを変えると、12か月すべてが変わります -->
        <var name="年" value="2027" description="表示する年" />
    </vars>

    <component name="月" previewWidth="250">
        <param name="月" default="1" />
        <box title="{月}月" titleAlign="center" titlePosition="inside" padding="8">
            <calendar month="%年%/{月}" cellHeight="35" />
        </box>
    </component>

    <screen name="年間カレンダー" width="800" height="auto" padding="16" gap="16">
        <heading>%年%年</heading>
        <grid columns="3" gap="12">
            <for count="12" counter="n">
                <use component="月">
                    <set name="月" value="{n}" />
                </use>
            </for>
        </grid>
    </screen>
</project>
`,
  },
];
