<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Mesa extends Model
{
    protected $table = 'mesas';

    protected $primaryKey = 'id';

    public $timestamps = true;

    protected $fillable = [
        'numero',
        'capacidad',
        'estado'
    ];

    public function reservas()
    {
        return $this->hasMany(Reserva::class, 'mesa_id');
    }
}