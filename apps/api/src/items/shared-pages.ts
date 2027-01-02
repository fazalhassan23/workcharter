import { Injectable } from '@nestjs/common';
import type { ItemPage } from '@workcharter/shared';

/**
 * After a change, everyone looking at a project asks for the same pages at once. Those
 * who ask while a page is being read get that reading instead of starting their own.
 * Nothing is kept once it has arrived.
 */
@Injectable()
export class SharedPages {
  private readonly reading = new Map<string, Promise<ItemPage>>();

  read(projectKey: string, after: string, load: () => Promise<ItemPage>): Promise<ItemPage> {
    const id = `${projectKey} ${after}`;
    const running = this.reading.get(id);
    if (running) return running;

    const page = load().finally(() => {
      if (this.reading.get(id) === page) this.reading.delete(id);
    });
    this.reading.set(id, page);
    return page;
  }

  /**
   * After a change, a reading that started before it is no longer good enough. A change
   * outside a project, such as to someone's name, can show up in any of them.
   */
  forget(projectKey?: string): void {
    for (const id of this.reading.keys()) {
      if (!projectKey || id.startsWith(`${projectKey} `)) this.reading.delete(id);
    }
  }
}
