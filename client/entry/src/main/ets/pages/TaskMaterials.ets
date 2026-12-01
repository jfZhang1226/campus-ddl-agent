import router from '@ohos.router';
import common from '@ohos.app.ability.common';
import { getClientStorage, ClientStorage } from '../data/ClientStorage';
import { Task, ChecklistItem, Notice } from '../domain/StorageModels';
import { ProposedTaskChange, ProposedChecklistState } from '../domain/CommitModels';
import { TaskChangeHistory } from '../domain/TaskHistory';
import { TaskActionsController, TaskActionsView, MaterialChoice } from '../tasks/TaskActionsController';
import { pendingExistingTaskId } from '../tasks/TaskActionContracts';

@Entry
@Component
struct TaskMaterials {
  @State tasks: Task[] = [];
  @State view: TaskActionsView = new TaskActionsView();
  @State changes: TaskChangeHistory[] = [];
  @State message: string = '';
  @State loading: boolean = false;
  @State materialName: string = '';
  @State taskName: string = '';
  @State effort: string = '';
  private storage: ClientStorage | null = null;
  private actions: TaskActionsController | null = null;

  aboutToAppear(): void {
    const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
    this.storage = getClientStorage(context.filesDir);
    this.actions = new TaskActionsController(this.storage.local, this.storage.tasks, this.storage.commits);
    this.actions.subscribe((view: TaskActionsView) => { this.view = view; });
    this.initialize();
  }
  aboutToDisappear(): void { this.actions?.dispose(); }
  private async initialize(): Promise<void> {
    await this.actions?.initialize();
    await this.reload();
  }
  private async reload(selectedId: string = ''): Promise<void> {
    if (this.storage === null || this.loading) return;
    this.loading = true; this.message = '';
    try {
      const result = await this.storage.tasks.list();
      if (!result.success || result.data === null) { this.message = result.message; return; }
      this.tasks = result.data.tasks;
      if (selectedId.length === 0 && this.view.pending !== null && this.view.pending.changes[0].action === 'create') {
        this.actions?.select(null); this.changes = []; this.effort = ''; return;
      }
      const pendingId: string = pendingExistingTaskId(this.view.pending);
      const id: string = selectedId || pendingId || (this.view.detail === null ? '' : this.view.detail.task.id);
      if (id.length > 0) await this.readDetail(id);
    } finally { this.loading = false; }
  }
  private async readDetail(id: string): Promise<void> {
    if (this.storage === null || this.actions === null) return;
    const result = await this.storage.tasks.get(id);
    if (!result.success || result.data === null) { this.message = result.message; return; }
    this.actions.select(result.data);
    this.effort = result.data.task.remainingMinutes === null ? '' : String(result.data.task.remainingMinutes);
    const history = await this.storage.tasks.history(id);
    if (!history.success || history.data === null) { this.changes = []; this.message = history.message; return; }
    this.changes = history.data.changes.slice().reverse();
  }
  private async selectTask(id: string): Promise<void> {
    if (this.locked()) return;
    if (this.actions?.hasLocalChanges()) { this.message = '请先保存材料勾选，或还原未保存勾选后再切换任务。'; return; }
    this.loading = true;
    try { await this.readDetail(id); this.message = ''; } finally { this.loading = false; }
  }
  private locked(): boolean { return this.loading || this.view.busy || this.view.pending !== null || this.view.recoveryRequired; }
  private async confirm(): Promise<void> {
    if (await this.actions?.confirm()) {
      this.materialName = ''; this.taskName = '';
      await this.reload(this.view.receipt === null ? '' : this.view.receipt.affectedTaskIds[0]);
    }
  }
  private async cancel(): Promise<void> { await this.actions?.cancel(); await this.reload(); }
  private async recover(): Promise<void> { await this.actions?.recover(); await this.reload(); }
  private saveEffort(): void {
    if (this.effort.trim().length === 0) this.actions?.prepareEffort(null);
    else if (/^\d+$/.test(this.effort.trim())) this.actions?.prepareEffort(Number(this.effort.trim()));
    else this.message = '剩余工时请填写非负整数分钟，未知请留空。';
  }
  private status(value: string): string {
    if (value === 'todo') return '待办';
    if (value === 'in_progress') return '进行中';
    if (value === 'ready') return '准备完成';
    if (value === 'submitted') return '用户已确认提交';
    if (value === 'done') return '普通待办已完成';
    if (value === 'cancelled') return '已取消';
    return value;
  }
  private taskText(task: Task | null): string {
    if (task === null) return '无（新建）';
    return task.title + ' · ' + this.status(task.status) + ' · 截止：' +
      (task.dueAt || task.deadlineDate || '未明确') + ' · 剩余分钟：' +
      (task.remainingMinutes === null ? '未知' : String(task.remainingMinutes));
  }

  @Builder
  confirmation() {
    if (this.view.pending !== null) {
      Column({ space: 10 }) {
        Text('请核对本次修改').fontSize(20).fontWeight(FontWeight.Bold)
        ForEach(this.view.pending.changes, (change: ProposedTaskChange) => {
          Text('修改前：' + this.taskText(change.before)).width('100%')
          Text('修改后：' + change.draft.title + ' · ' + this.status(change.draft.status) +
            ' · 剩余分钟：' + (change.draft.remainingMinutes === null ? '未知' : String(change.draft.remainingMinutes))).width('100%')
          if (change.confirmSubmission === true) {
            Text('你将声明已完成校方提交。此操作只记录你的确认，不会代交文件，也不会验证学校平台是否收到。')
              .fontColor('#8C3C16').width('100%')
          }
        }, (change: ProposedTaskChange) => change.taskId)
        ForEach(this.view.pending.checklistUpdates || [], (item: ProposedChecklistState) => {
          Text(item.before.label + '：' + (item.before.state === 'prepared' ? '已准备' : '待准备') + ' → ' +
            (item.state === 'prepared' ? '已准备' : '待准备')).width('100%')
        }, (item: ProposedChecklistState) => item.itemId)
        ForEach(this.view.pending.checklistItems || [], (item: ChecklistItem) => {
          Text('新增材料：' + item.label + ' · 待准备 · ' + (item.sourceNoticeId === null ? '人工补充' : '关联通知')).width('100%')
        }, (item: ChecklistItem) => item.id)
        Button('确认保存本次修改').id('materials-confirm').enabled(!this.view.busy && !this.view.recoveryRequired)
          .onClick(() => this.confirm())
        Button('放弃本次修改').id('materials-cancel').enabled(!this.view.busy && !this.view.recoveryRequired)
          .onClick(() => this.cancel())
      }.padding(16).width('100%').backgroundColor('#FFF3D8').borderRadius(12)
    }
  }

  @Builder
  detail() {
    if (this.view.detail !== null) {
      Column({ space: 12 }) {
        Text(this.view.detail.task.title).fontSize(22).fontWeight(FontWeight.Bold).width('100%')
        Text(this.status(this.view.detail.task.status)).id('materials-task-status').width('100%')
        Text('正式截止：' + (this.view.detail.task.dueAt || this.view.detail.task.deadlineDate || '未明确')).width('100%')
        Text('提交渠道：' + (this.view.detail.task.submissionChannel || '未指定')).width('100%')
        Text('材料勾选只表示你已准备该材料；准备完成和已提交分别确认。').fontSize(14).fontColor('#617589')
        ForEach(this.view.materials, (item: MaterialChoice, index: number) => {
          Button((this.view.materials[index].state === 'prepared' ? '☑ 已准备  ' : '☐ 待准备  ') + this.view.materials[index].label)
            .id('material-' + item.itemId).width('100%').fontSize(16)
            .enabled(!this.locked() && !['done', 'cancelled'].includes(this.view.detail!.task.status))
            .onClick(() => this.actions?.toggle(item.itemId))
        }, (item: MaterialChoice) => item.itemId)
        if (this.view.materials.length === 0) { Text('当前没有材料清单。').width('100%') }
        Row({ space: 8 }) {
          Button('保存材料勾选').id('materials-stage').enabled(!this.locked()).onClick(() => this.actions?.prepareMaterials())
          Button('还原未保存勾选').enabled(!this.locked()).onClick(() => this.actions?.discardLocalChanges())
        }
        TextInput({ text: this.materialName, placeholder: '人工补充材料名称' }).id('materials-new-label')
          .enabled(!this.locked()).onChange((text: string) => { this.materialName = text; })
        Button(this.view.detail.task.status === 'done' ? '追加新事项并重新开始' : '追加人工材料')
          .id('materials-add').enabled(!this.locked()).onClick(() => this.actions?.prepareAddMaterial(this.materialName))
        TextInput({ text: this.effort, placeholder: '剩余工时（分钟），留空为未知' }).id('materials-effort')
          .enabled(!this.locked()).onChange((text: string) => { this.effort = text; })
        Button('核对剩余工时').enabled(!this.locked()).onClick(() => this.saveEffort())
        if (!['submitted', 'done', 'cancelled'].includes(this.view.detail.task.status)) {
          Row({ space: 8 }) {
            Button('继续处理').enabled(!this.locked()).onClick(() => this.actions?.prepareStatus('progress'))
            Button('标记准备完成').id('materials-ready').enabled(!this.locked()).onClick(() => this.actions?.prepareStatus('ready'))
          }
          if (this.view.materials.length === 0 && this.view.detail.task.submissionChannel === null) {
            Button('完成普通待办').enabled(!this.locked()).onClick(() => this.actions?.prepareStatus('done'))
          }
          Button('取消任务').enabled(!this.locked()).onClick(() => this.actions?.prepareStatus('cancel'))
        }
        if (this.view.detail.task.status === 'ready' || this.view.detail.task.status === 'submitted') {
          if (this.view.needsSubmissionReview) { Text('要求已有变化，原提交声明保留；请重新核对材料与实际提交。').fontColor('#8C3C16') }
          Button('我确认已提交').id('materials-submit').enabled(!this.locked()).onClick(() => this.actions?.prepareStatus('submit'))
        }
        Text('通知来源').fontSize(19).fontWeight(FontWeight.Bold).width('100%')
        ForEach(this.view.detail.notices, (notice: Notice) => {
          Column({ space: 4 }) {
            Text(notice.sourceLabel || '通知').fontWeight(FontWeight.Bold).width('100%')
            Text(notice.rawText).width('100%').copyOption(CopyOptions.InApp)
          }.width('100%')
        }, (notice: Notice) => notice.id)
        Text('变更与提交记录').fontSize(19).fontWeight(FontWeight.Bold).width('100%')
        if (this.changes.length === 0) { Text('没有可回读的确认操作；旧 CRUD 不补造历史。').width('100%') }
        ForEach(this.changes, (record: TaskChangeHistory) => {
          Column({ space: 6 }) {
            Text(record.confirmedAt).fontSize(13).width('100%')
            Text('前：' + this.taskText(record.before)).width('100%')
            Text('后：' + this.taskText(record.after)).width('100%')
            if (record.materialsAfter !== null) {
              ForEach(record.materialsAfter, (item: ChecklistItem) => {
                Text(item.label + ' · ' + (item.state === 'prepared' ? '已准备' : '待准备') +
                  (item.sourceNoticeId === null ? ' · 人工补充' : ' · 通知来源')).fontSize(14).width('100%')
              }, (item: ChecklistItem) => item.id)
            } else { Text('旧协议未保存本次完整材料前后值。').fontSize(13).width('100%') }
            if (record.submission !== null) { Text('用户提交声明：' + record.submission.confirmedSubmittedAt).fontColor('#176766').width('100%') }
          }.padding(12).width('100%').backgroundColor('#F0F5F7').borderRadius(8)
        }, (record: TaskChangeHistory) => record.operationId)
      }.width('100%').alignItems(HorizontalAlign.Start)
    }
  }

  build() {
    Column() {
      Row() {
        Button('返回').onClick(() => router.back())
        Text('任务清单与状态').fontSize(22).fontWeight(FontWeight.Bold).layoutWeight(1)
        Button('重读结果').id('materials-recover').enabled(!this.loading && !this.view.busy).onClick(() => this.recover())
      }.padding(12).width('100%')
      Scroll() {
        Column({ space: 14 }) {
          if (this.message.length > 0) { Text(this.message).fontColor('#9B342B').width('100%') }
          if (this.view.notice.length > 0) { Text(this.view.notice).id('materials-notice').width('100%') }
          this.confirmation()
          if (this.view.receipt !== null) { Text('最近确认结果：' + this.view.receipt.confirmedAt).fontColor('#176766').width('100%') }
          if (this.tasks.length === 0 && !this.loading) { Text('暂无任务，请先在任务助手或通知导入中确认保存。') }
          TextInput({ text: this.taskName, placeholder: '人工添加普通待办' }).id('materials-new-task')
            .enabled(!this.locked()).onChange((text: string) => { this.taskName = text; })
          Button('核对新待办').id('materials-create').enabled(!this.locked()).onClick(() => this.actions?.prepareTask(this.taskName))
          ForEach(this.tasks, (task: Task, index: number) => {
            Button(this.tasks[index].title + ' · ' + this.status(this.tasks[index].status)).id('materials-task-' + task.id).width('100%')
              .enabled(!this.locked()).onClick(() => this.selectTask(task.id))
          }, (task: Task) => task.id)
          this.detail()
        }.padding(16).width('100%')
      }.layoutWeight(1).width('100%')
    }.width('100%').height('100%').backgroundColor('#FFFFFF')
  }
}
