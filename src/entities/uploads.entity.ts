import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

// Imagen subida desde la app (fotos de vehículos, galerías, builds).
// Se guarda en Postgres para que no se pierda en Railway, donde el disco se borra en cada despliegue
@Entity({ name: 'Uploads', schema: 'public' })
export class Uploads {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp with time zone',
    default: () => 'now()',
  })
  created_at: Date;

  @Column({ name: 'user_id', type: 'bigint' })
  user_id: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 50 })
  mime_type: string;

  @Column({ name: 'size', type: 'int' })
  size: number;

  // Los bytes de la imagen. select: false para no traerlos en consultas normales
  @Column({ name: 'data', type: 'bytea', select: false })
  data: Buffer;
}
