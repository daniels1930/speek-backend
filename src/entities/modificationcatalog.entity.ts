import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Modifications } from './modifications.entity';

@Entity({ name: 'ModificationCatalog', schema: 'public' })
export class ModificationCatalog {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ type: 'text', unique: true })
  code: string; // ej: 'RINES_18', 'ESCAPE_DEPORTIVO'

  @Column({ type: 'text' })
  name: string; // ej: 'Rines 18 pulgadas'

  @Column({ type: 'text', nullable: true })
  category: string | null; // ej: 'Rines', 'Suspensión', 'Motor'

  @OneToMany(() => Modifications, (modification) => modification.modification_catalog)
  modifications: Modifications[];
}
