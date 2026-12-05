import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type {
  AddDocumentCommentPayload,
  DocumentCategory,
  ProjectDocument,
  UploadDocumentRevisionPayload,
} from '../../../../data/models';
import { BzIconComponent, EmptyStateComponent, StatusBadgeComponent } from '../../../../shared/components';

const DISCIPLINES: readonly ('All' | DocumentCategory)[] = [
  'All',
  'Architectural',
  'Structural',
  'MEP',
  'QS / BOQ',
  'Contracts',
];

@Component({
  selector: 'app-workspace-documents-tab',
  standalone: true,
  imports: [DatePipe, FormsModule, BzIconComponent, StatusBadgeComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="doc-head">
      <div>
        <h2 class="bz-card-title">Controlled Documents & Drawings Register</h2>
        <p class="bz-page-subtitle">
          Append-only revision history. Tech check records review; only Contractor PM may publish revisions to the Owner App.
        </p>
      </div>
      <button
        type="button"
        class="bz-btn bz-btn-primary bz-btn-sm"
        (click)="showUpload.set(!showUpload())"
      >
        <app-bz-icon name="upload" [size]="15" />
        <span>{{ showUpload() ? 'Close Upload' : 'Upload Revision' }}</span>
      </button>
    </div>

    @if (showUpload()) {
      <form class="bz-card doc-upload" (ngSubmit)="submitUpload()">
        <h3 class="bz-card-title">Upload Controlled Document / Revision</h3>
        <div class="doc-upload-grid">
          <div>
            <label class="bz-label" for="doc-title">Document Title</label>
            <input
              id="doc-title"
              class="bz-input"
              name="title"
              [ngModel]="uploadTitle()"
              (ngModelChange)="uploadTitle.set($event)"
              placeholder="e.g. A-201 Ground & First Floor Architectural Plans"
              required
            />
          </div>
          <div>
            <label class="bz-label" for="doc-cat">Discipline</label>
            <select
              id="doc-cat"
              class="bz-select"
              name="category"
              [ngModel]="uploadCategory()"
              (ngModelChange)="uploadCategory.set($event)"
            >
              <option value="Architectural">Architectural</option>
              <option value="Structural">Structural</option>
              <option value="MEP">MEP</option>
              <option value="QS / BOQ">QS / BOQ</option>
              <option value="Contracts">Contracts</option>
            </select>
          </div>
          <div>
            <label class="bz-label" for="doc-rev">Revision Tag</label>
            <input
              id="doc-rev"
              class="bz-input"
              name="revision"
              [ngModel]="uploadRevisionTag()"
              (ngModelChange)="uploadRevisionTag.set($event)"
              placeholder="Rev C"
            />
          </div>
          <div>
            <label class="bz-label" for="doc-file">File (PDF, DWG, DXF, Image)</label>
            <input
              id="doc-file"
              type="file"
              class="bz-input"
              accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.webp"
              (change)="onFilePicked($event)"
            />
          </div>
        </div>
        <div class="doc-upload-footer">
          <label class="doc-check">
            <input
              type="checkbox"
              [ngModel]="requiresAck()"
              (ngModelChange)="requiresAck.set($event)"
              name="requiresAck"
            />
            <span>Require Owner formal acknowledgement upon publish</span>
          </label>
          <button type="submit" class="bz-btn bz-btn-primary" [disabled]="busy() || !uploadTitle().trim() || !uploadFileName()">
            Append Revision
          </button>
        </div>
      </form>
    }

    <div class="doc-toolbar">
      <div class="bz-filter-pills">
        @for (cat of disciplines; track cat) {
          <button
            type="button"
            class="bz-pill-btn"
            [class.active]="activeDiscipline() === cat"
            (click)="activeDiscipline.set(cat)"
          >
            {{ cat }}
          </button>
        }
      </div>
      <input
        type="search"
        class="bz-input doc-search"
        [ngModel]="search()"
        (ngModelChange)="search.set($event)"
        placeholder="Search drawing number or title..."
      />
    </div>

    <div class="doc-split">
      <!-- Master Register -->
      <section class="bz-card">
        <div class="doc-table-wrap">
          <table class="bz-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Category</th>
                <th>Latest</th>
                <th>Owner Visibility</th>
              </tr>
            </thead>
            <tbody>
              @for (doc of filteredDocs(); track doc.id) {
                <tr
                  class="doc-row"
                  [class.is-selected]="selectedDoc()?.id === doc.id"
                  (click)="selectedDocId.set(doc.id)"
                >
                  <td>
                    <strong>{{ doc.title }}</strong>
                    <div class="doc-sub">{{ doc.revisions.length }} revision(s)</div>
                  </td>
                  <td>{{ doc.category }}</td>
                  <td>{{ doc.revisions[0]?.revision || '—' }}</td>
                  <td>
                    <app-status-badge
                      [status]="doc.revisions[0]?.isPublishedToOwner ? 'PublishedToOwner' : 'Draft'"
                    />
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4">No matching documents in this discipline.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Detail Revision Inspector -->
      <section class="bz-card">
        @if (selectedDoc(); as doc) {
          <h3 class="bz-card-title">{{ doc.title }}</h3>
          <p class="bz-page-subtitle">{{ doc.category }} · Controlled Revision History</p>

          <div class="doc-rev-list">
            @for (rev of doc.revisions; track rev.id) {
              <article class="bz-card-compact">
                <div class="doc-rev-head">
                  <div>
                    <strong>{{ rev.revision }}</strong> · <span>{{ rev.fileName }}</span>
                    <div class="doc-sub">
                      Uploaded by {{ rev.uploadedByName }} on {{ rev.uploadedAt | date: 'MMM d, y' }}
                    </div>
                  </div>
                  <div class="doc-rev-badges">
                    @if (rev.techReviewOutcome) {
                      <app-status-badge status="TechChecked" />
                    }
                    @if (rev.isWithdrawn) {
                      <app-status-badge status="Cancelled" customLabel="Withdrawn" />
                    } @else if (rev.isPublishedToOwner) {
                      <app-status-badge status="PublishedToOwner" />
                    }
                  </div>
                </div>

                @if (!rev.isSuperseded && !rev.isWithdrawn) {
                  <div class="doc-rev-actions">
                    @if (!rev.techReviewOutcome) {
                      <button
                        type="button"
                        class="bz-btn bz-btn-secondary bz-btn-sm"
                        [disabled]="busy()"
                        (click)="techCheck.emit({ docId: doc.id, revId: rev.id })"
                      >
                        Run Tech Check
                      </button>
                    }
                    @if (isPm() && !rev.isPublishedToOwner) {
                      <button
                        type="button"
                        class="bz-btn bz-btn-success bz-btn-sm"
                        [disabled]="busy()"
                        (click)="publishRevision.emit({ docId: doc.id, revId: rev.id })"
                      >
                        Publish to Owner
                      </button>
                    }
                    @if (isPm() && rev.isPublishedToOwner) {
                      <button
                        type="button"
                        class="bz-btn bz-btn-danger bz-btn-sm"
                        [disabled]="busy()"
                        (click)="withdrawRevision.emit({ docId: doc.id, revId: rev.id })"
                      >
                        Withdraw
                      </button>
                    }
                  </div>
                }
              </article>
            }
          </div>

          <div class="doc-comments">
            <h4 class="bz-label">Sheet Notes & Markups</h4>
            @for (c of doc.comments; track c.id) {
              <div class="doc-comment">
                <strong>{{ c.authorName }}</strong> ({{ c.authorRole }}): {{ c.text }}
              </div>
            }
            <form class="doc-comment-form" (ngSubmit)="submitComment(doc.id)">
              <input
                type="text"
                class="bz-input"
                name="commentText"
                [ngModel]="commentDraft()"
                (ngModelChange)="commentDraft.set($event)"
                placeholder="Add revision clarification note..."
              />
              <button type="submit" class="bz-btn bz-btn-secondary bz-btn-sm" [disabled]="busy() || !commentDraft().trim()">
                Add Note
              </button>
            </form>
          </div>
        } @else {
          <app-empty-state
            icon="file-text"
            title="Select a Document"
            description="Choose a drawing or document from the register to inspect revisions and publish status."
          />
        }
      </section>
    </div>
  `,
  styles: [
    `
      .doc-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 14px;
      }
      .doc-upload {
        margin-bottom: 16px;
      }
      .doc-upload-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 12px;
        margin-top: 12px;
      }
      .doc-upload-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-top: 12px;
        flex-wrap: wrap;
      }
      .doc-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.8125rem;
      }
      .doc-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      }
      .doc-search {
        max-width: 260px;
      }
      .doc-split {
        display: grid;
        grid-template-columns: 1.1fr 0.9fr;
        gap: 16px;
        @media (max-width: 960px) {
          grid-template-columns: 1fr;
        }
      }
      .doc-table-wrap {
        overflow-x: auto;
      }
      .doc-row {
        cursor: pointer;
        &.is-selected {
          background: var(--bz-orange-soft);
        }
      }
      .doc-sub {
        font-size: 0.72rem;
        color: var(--bz-text-secondary);
      }
      .doc-rev-list {
        display: grid;
        gap: 10px;
        margin-top: 12px;
      }
      .doc-rev-head {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .doc-rev-badges {
        display: flex;
        gap: 6px;
      }
      .doc-rev-actions {
        display: flex;
        gap: 8px;
        margin-top: 10px;
        flex-wrap: wrap;
      }
      .doc-comments {
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid var(--bz-slate-200);
      }
      .doc-comment {
        font-size: 0.8125rem;
        padding: 6px 0;
      }
      .doc-comment-form {
        display: flex;
        gap: 8px;
        margin-top: 8px;
      }
    `,
  ],
})
export class WorkspaceDocumentsTabComponent {
  readonly documents = input<readonly ProjectDocument[]>([]);
  readonly isPm = input<boolean>(false);
  readonly busy = input<boolean>(false);

  readonly uploadRevision = output<UploadDocumentRevisionPayload>();
  readonly techCheck = output<{ docId: string; revId: string }>();
  readonly publishRevision = output<{ docId: string; revId: string }>();
  readonly withdrawRevision = output<{ docId: string; revId: string }>();
  readonly addComment = output<{ docId: string; payload: AddDocumentCommentPayload }>();

  readonly disciplines = DISCIPLINES;
  readonly activeDiscipline = signal<'All' | DocumentCategory>('All');
  readonly search = signal<string>('');
  readonly selectedDocId = signal<string>('');

  readonly showUpload = signal<boolean>(false);
  readonly uploadTitle = signal<string>('');
  readonly uploadCategory = signal<DocumentCategory>('Architectural');
  readonly uploadRevisionTag = signal<string>('Rev C');
  readonly uploadFileName = signal<string>('');
  readonly requiresAck = signal<boolean>(true);
  readonly commentDraft = signal<string>('');

  readonly filteredDocs = computed(() => {
    const disc = this.activeDiscipline();
    const q = this.search().trim().toLowerCase();
    return this.documents().filter((d) => {
      if (disc !== 'All' && d.category !== disc) return false;
      if (!q) return true;
      return d.title.toLowerCase().includes(q) || d.category.toLowerCase().includes(q);
    });
  });

  readonly selectedDoc = computed<ProjectDocument | null>(() => {
    const id = this.selectedDocId();
    const list = this.filteredDocs();
    return list.find((d) => d.id === id) ?? (list.length > 0 ? list[0] : null);
  });

  onFilePicked(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (file) {
      this.uploadFileName.set(file.name);
    }
  }

  submitUpload(): void {
    const title = this.uploadTitle().trim();
    const fileName = this.uploadFileName().trim();
    if (!title || !fileName) return;

    this.uploadRevision.emit({
      title,
      category: this.uploadCategory(),
      fileName,
      revision: this.uploadRevisionTag().trim() || 'v1.0',
      requiresAcknowledgement: this.requiresAck(),
    });
    this.uploadTitle.set('');
    this.uploadFileName.set('');
    this.showUpload.set(false);
  }

  submitComment(docId: string): void {
    const text = this.commentDraft().trim();
    if (!text) return;
    this.addComment.emit({ docId, payload: { text } });
    this.commentDraft.set('');
  }
}
