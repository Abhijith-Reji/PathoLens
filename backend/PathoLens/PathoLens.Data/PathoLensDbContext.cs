using PathoLens.Data.Models;
using System;
using System.Data.Entity;

namespace PathoLens.Data
{
    public class PathoLensDbContext :  DbContext
    {
        public PathoLensDbContext() : base("name=PathoLensDb")
        {   
        }

        public DbSet<User> Users { get; set; } 
        public DbSet<Patient> Patients { get; set; }
        public DbSet<Slide> Slides { get; set; }
        public DbSet<Annotation> Annotations { get; set; }

        protected override void OnModelCreating(DbModelBuilder modelBuilder)
        {
            modelBuilder.Properties<DateTime>()
                .Configure(c => c.HasColumnType("datetime2"));
            base.OnModelCreating(modelBuilder);
        }
    }
}
