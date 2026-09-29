import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Modifications } from './modifications.entity';

export enum ModificationPhotoType {
  Before = 'before',
  After = 'after',
}

@Entity({ name: 'ModificationPhotos', schema: 'public' })
export class ModificationPhotos {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'modification_id', type: 'bigint' })
  modification_id: string;

  @Column({ name: 'photo_url', type: 'text' })
  photo_url: string;

  @Column({ name: 'photo_type', type: 'enum', enum: ModificationPhotoType, nullable: true })
  photo_type: ModificationPhotoType | null;

  @ManyToOne(() => Modifications, (modification) => modification.photos, { onDelete: 'CASCADE' }) // al borrar la modificación se borran sus fotos
  @JoinColumn({ name: 'modification_id' })
  modification: Modifications;
}
